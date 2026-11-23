import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * The storyline canvas. One WebGL shader draws the whole architecture story in
 * ink on paper: the blocks are drawn, the proposal arrives dashed, the commit
 * turns it solid, the sheet compiles into ruled lines. Scroll is the timeline.
 * Everything is vector maths in the fragment shader, so there is no 3D library
 * and no second bundle: roughly a page of GLSL.
 */

const VERTEX = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;

uniform vec2 u_res;
uniform float u_progress;
uniform float u_time;
uniform vec2 u_pointer;
uniform vec3 u_paper;
uniform vec3 u_ink;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float aspect = u_res.x / u_res.y;
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  float t = u_time;

  // The sheet ruling: a dot at every grid intersection, softened at distance.
  vec2 cell = fract(p / 0.052 + 0.5) - 0.5;
  float grid = 1.0 - smoothstep(0.0012, 0.0032, length(cell) * 0.052);
  float reach = 1.0 + 1.6 * exp(-length(p - u_pointer) * 7.0);
  float ink = grid * 0.14 * reach;

  // Ink bloom under the pointer: a soft wash, like a nib resting on the paper.
  float bloom = exp(-length(p - u_pointer) * 5.5) * 0.05;
  ink += bloom * reach;

  // Presence arcs: three slow rings that open as the story advances.
  vec2 center = vec2(0.44, -0.28);
  float rings = 0.0;
  for (int i = 0; i < 3; i += 1) {
    float fi = float(i);
    float radius = 0.18 + fi * 0.11 + sin(t * 0.35 + fi) * 0.006;
    float d = abs(length(p - center) - radius);
    rings += (1.0 - smoothstep(0.0, 0.0022, d)) * (0.16 - fi * 0.04);
  }
  ink += rings * smoothstep(0.05, 0.3, u_progress);

  // A scroll-linked ink wash that rises across the bottom of the sheet.
  float wash = smoothstep(0.82, 1.0, u_progress) * smoothstep(0.25, -0.45, p.y);
  ink += wash * 0.05;

  // Paper grain: fixed, barely there, never a texture asset.
  ink += (hash(floor(gl_FragCoord.xy)) - 0.5) * 0.012;

  vec3 color = mix(u_paper, u_ink, clamp(ink, 0.0, 1.0));
  gl_FragColor = vec4(color, 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function hexToRgb(value: string) {
  const hex = value.replace("#", "").trim();
  const pairs =
    hex.length === 3
      ? [...hex].map((part) => part + part)
      : [hex.slice(0, 2), hex.slice(2, 4), hex.slice(4, 6)];
  return pairs.map((part) => Number.parseInt(part, 16) / 255);
}

export function initStory(canvas: HTMLCanvasElement | null): () => void {
  if (!canvas) return () => {};
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const gl =
    canvas.getContext("webgl", { antialias: true, alpha: false }) ??
    (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);
  if (!gl) {
    canvas.hidden = true;
    return () => {};
  }

  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return () => {};
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return () => {};
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "a_pos");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uniforms = {
    res: gl.getUniformLocation(program, "u_res"),
    progress: gl.getUniformLocation(program, "u_progress"),
    time: gl.getUniformLocation(program, "u_time"),
    pointer: gl.getUniformLocation(program, "u_pointer"),
    paper: gl.getUniformLocation(program, "u_paper"),
    ink: gl.getUniformLocation(program, "u_ink"),
  };

  let progress = 0;
  let pointer: [number, number] = [0, 0];
  let frame = 0;
  let start = performance.now();

  const resize = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const box = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(box.width * ratio));
    const height = Math.max(1, Math.round(box.height * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    if (reduced) draw();
  };

  const tokens = () => {
    const style = getComputedStyle(document.documentElement);
    return {
      paper: hexToRgb(style.getPropertyValue("--paper")),
      ink: hexToRgb(style.getPropertyValue("--ink")),
    };
  };

  const draw = () => {
    frame = 0;
    const { paper, ink } = tokens();
    gl.uniform2f(uniforms.res, canvas.width, canvas.height);
    gl.uniform1f(uniforms.progress, progress);
    gl.uniform1f(uniforms.time, reduced ? 2.4 : (performance.now() - start) / 1000);
    gl.uniform2f(uniforms.pointer, pointer[0], pointer[1]);
    gl.uniform3f(uniforms.paper, paper[0] ?? 0, paper[1] ?? 0, paper[2] ?? 0);
    gl.uniform3f(uniforms.ink, ink[0] ?? 0, ink[1] ?? 0, ink[2] ?? 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!reduced && document.visibilityState === "visible") frame = requestAnimationFrame(draw);
  };

  // Scroll progress through the story section only, mapped to five stages.
  const story = canvas.closest<HTMLElement>("[data-story]");
  const figure = document.querySelector<SVGElement>("[data-story-figure]");
  let stage = -1;
  const measure = () => {
    if (!story) return;
    const box = story.getBoundingClientRect();
    const span = Math.max(1, box.height - innerHeight);
    progress = Math.min(1, Math.max(0, -box.top / span));
    canvas.style.setProperty("--story-progress", String(progress));
    // Five chapters share the scroll evenly; each one turns the drawing on.
    const next = Math.min(4, Math.max(0, Math.floor(progress * 5 + 0.08)));
    if (figure && next !== stage) {
      stage = next;
      figure.dataset.stage = String(next);
    }
    draw();
  };

  const onPointer = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    const aspect = box.width / Math.max(1, box.height);
    pointer = [
      (event.clientX - box.left) / box.width - 0.5,
      -((event.clientY - box.top) / box.height - 0.5),
    ];
    pointer[0] *= aspect;
    if (reduced) draw();
  };

  const onVisibility = () => {
    if (document.visibilityState === "visible" && !reduced && !frame) {
      start = performance.now();
      draw();
    }
  };

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  addEventListener("resize", measure, { passive: true });
  addEventListener("scroll", measure, { passive: true });
  addEventListener("pointermove", onPointer, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);

  resize();
  measure();
  if (!reduced) {
    frame = requestAnimationFrame(draw);

    // Chapter copy and the sheet index ride the same scroll.
    gsap.registerPlugin(ScrollTrigger);
    gsap.utils.toArray<HTMLElement>("[data-chapter]").forEach((chapter, index) => {
      gsap.fromTo(
        chapter.querySelectorAll("[data-rise]"),
        { y: 22 },
        {
          y: 0,
          duration: 0.7,
          stagger: 0.07,
          ease: "power2.out",
          scrollTrigger: { trigger: chapter, start: "top 75%", toggleActions: "play none none none" },
        },
      );
      ScrollTrigger.create({
        trigger: chapter,
        start: "top 55%",
        end: "bottom 45%",
        onToggle: (self) => {
          if (!self.isActive) return;
          document.querySelectorAll("[data-chapter]").forEach((item, itemIndex) => {
            item.setAttribute("data-current", String(itemIndex === index));
          });
          document.documentElement.style.setProperty("--story-step", String(index + 1));
        },
      });
    });
  }

  return () => {
    if (frame) cancelAnimationFrame(frame);
    observer.disconnect();
    removeEventListener("resize", measure);
    removeEventListener("scroll", measure);
    removeEventListener("pointermove", onPointer);
    document.removeEventListener("visibilitychange", onVisibility);
    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
  };
}
