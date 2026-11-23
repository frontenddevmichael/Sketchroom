import gsap from "gsap";
import { renderSceneToSVG, type SceneState } from "./renderer";
import { createDefaultScene } from "./scene";
import type { SceneData } from "./types";

export type SceneCanvasOptions = {
  container: HTMLElement;
  initialT?: number;
  interactive?: boolean;
  onStepChange?: (step: number) => void;
};

export class SceneCanvas {
  private container: HTMLElement;
  private scene: SceneData;
  private state: SceneState;
  private isDestroyed = false;
  private animFrameId = 0;
  private startTime = performance.now();
  private timeline: gsap.core.Timeline | null = null;
  private options: SceneCanvasOptions;

  constructor(options: SceneCanvasOptions) {
    this.options = options;
    this.container = options.container;
    this.scene = createDefaultScene();
    this.state = {
      t: options.initialT ?? 0,
      time: 0,
      queueProgress: 1, // default placed
      queueCommitted: false,
      commitSettling: 0,
      pulseArcs: true,
      hoveredBlockId: null,
      pointerParallax: { x: 0, y: 0 },
      activeProposalStep: 0,
    };

    this.render();
    this.setupListeners();
    this.startLoop();
  }

  private render(): void {
    if (this.isDestroyed) return;
    const svgMarkup = renderSceneToSVG(this.scene, this.state);
    this.container.innerHTML = svgMarkup;
    this.bindBlockEvents();
  }

  private bindBlockEvents(): void {
    if (!this.options.interactive) return;
    const blockElements = this.container.querySelectorAll(".scene-block");
    blockElements.forEach((el) => {
      el.addEventListener("mouseenter", () => {
        const id = el.getAttribute("id");
        if (id) {
          this.state.hoveredBlockId = id;
          this.render();
        }
      });
      el.addEventListener("mouseleave", () => {
        this.state.hoveredBlockId = null;
        this.render();
      });
    });
  }

  private setupListeners(): void {
    if (!this.options.interactive) return;
    const onMouseMove = (e: MouseEvent) => {
      const rect = this.container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      this.pointer(x, y);
    };

    this.container.addEventListener("mousemove", onMouseMove);
  }

  private startLoop(): void {
    const loop = (now: number) => {
      if (this.isDestroyed) return;
      this.state.time = (now - this.startTime) / 1000;

      // Only re-render when animated or idling
      if (this.state.t < 0.99 || this.state.commitSettling > 0) {
        // Light updates during idle drift / arcs
        const cursors = this.container.querySelector("#cursors");
        if (cursors && this.state.t === 0) {
          // Keep loop alive for smooth drift
        }
      }

      this.animFrameId = requestAnimationFrame(loop);
    };
    this.animFrameId = requestAnimationFrame(loop);
  }

  /**
   * API: scrub(progress)
   * Directly sets the projection parameter t in [0, 1].
   */
  public scrub(progress: number): void {
    const clamped = Math.max(0, Math.min(1, progress));
    if (Math.abs(this.state.t - clamped) > 0.001) {
      this.state.t = clamped;
      this.render();
    }
  }

  /**
   * API: pointer(x, y)
   * Updates pointer coordinates for 3D parallax.
   */
  public pointer(x: number, y: number): void {
    this.state.pointerParallax = {
      x: Math.max(-1, Math.min(1, x)),
      y: Math.max(-1, Math.min(1, y)),
    };
    this.render();
  }

  /**
   * API: setState(name)
   * Transitions scene states.
   */
  public setState(name: string): void {
    switch (name) {
      case "sketch":
        this.state.queueProgress = 0;
        this.state.queueCommitted = false;
        this.state.activeProposalStep = 1;
        break;
      case "propose":
        this.state.queueProgress = 1;
        this.state.queueCommitted = false;
        this.state.activeProposalStep = 2;
        break;
      case "commit":
        this.state.queueProgress = 1;
        this.state.queueCommitted = true;
        this.state.activeProposalStep = 3;
        this.triggerCommitSettle();
        break;
      case "export":
        this.state.queueProgress = 1;
        this.state.queueCommitted = true;
        this.state.activeProposalStep = 4;
        break;
      default:
        break;
    }
    this.render();
  }

  /**
   * API: play(label)
   * Plays predefined animation sequences with GSAP.
   */
  public play(label: string): void {
    if (this.timeline) {
      this.timeline.kill();
    }

    this.timeline = gsap.timeline();

    if (label === "load") {
      // Hero load sequence:
      // 1. Arm lowers queue block (progress 0 -> 1)
      // 2. Cursor clicks
      // 3. Commit settle fires (dashed -> solid with 120ms settle)
      this.state.queueProgress = 0;
      this.state.queueCommitted = false;
      this.render();

      this.timeline
        .to(this.state, {
          queueProgress: 1,
          duration: 1.4,
          ease: "power2.inOut",
          onUpdate: () => this.render(),
        })
        .call(() => {
          this.triggerCommitSettle();
        }, undefined, "+=0.3");
    } else if (label === "propose-cycle") {
      this.timeline
        .set(this.state, { queueCommitted: false, queueProgress: 0 })
        .to(this.state, {
          queueProgress: 1,
          duration: 1.2,
          ease: "power2.out",
          onUpdate: () => this.render(),
        })
        .call(() => {
          this.triggerCommitSettle();
        }, undefined, "+=0.4");
    }
  }

  private triggerCommitSettle(): void {
    this.state.queueCommitted = true;
    this.state.commitSettling = 1;
    this.render();

    gsap.to(this.state, {
      commitSettling: 0,
      duration: 0.24, // 120ms down + 120ms settle
      ease: "power2.out",
      onUpdate: () => this.render(),
    });
  }

  public getProjectionT(): number {
    return this.state.t;
  }

  public destroy(): void {
    this.isDestroyed = true;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
    }
    if (this.timeline) {
      this.timeline.kill();
    }
  }
}
