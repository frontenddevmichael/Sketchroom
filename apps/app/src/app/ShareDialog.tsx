import { useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, Copy, Link2, Mail, Trash2, X } from "lucide-react";
import { Avatar, Button, Dialog, Input, Pill, Select, Skeleton } from "@sketchroom/ui";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import styles from "./share-dialog.module.css";

export type ShareRoom = { id: Id<"rooms">; name: string };

type InviteRole = "editor" | "viewer";

const dateFmt = new Intl.DateTimeFormat("en-NG", { month: "short", day: "numeric" });

export function ShareDialog({
  room,
  onOpenChange,
}: {
  room: ShareRoom | null;
  onOpenChange: (open: boolean) => void;
}) {
  // Keep the last room while the dialog animates closed.
  const [shown, setShown] = useState<ShareRoom | null>(room);
  useEffect(() => {
    if (room) setShown(room);
  }, [room]);
  const members = useQuery(api.members.list, shown ? { roomId: shown.id } : "skip");
  const invites = useQuery(api.invites.list, shown ? { roomId: shown.id } : "skip");
  const createInvite = useMutation(api.invites.create);
  const revokeInvite = useMutation(api.invites.revoke);
  const setRole = useMutation(api.members.setRole);
  const removeMember = useMutation(api.members.remove);

  const [email, setEmail] = useState("");
  const [role, setRoleState] = useState<InviteRole>("editor");
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const close = (open: boolean) => {
    if (!open) {
      setLink(null);
      setCopied(false);
      setEmail("");
      setRoleState("editor");
      setConfirmRemoveId(null);
    }
    onOpenChange(open);
  };

  const copyLink = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      return true;
    } catch {
      setCopied(false);
      return false;
    }
  };

  const createLink = async () => {
    if (!shown || busy) return;
    setBusy(true);
    try {
      const cleaned = email.trim().toLowerCase();
      const { token } = await createInvite({
        roomId: shown.id,
        ...(cleaned ? { email: cleaned } : {}),
        role,
      });
      const value = `${window.location.origin}${import.meta.env.BASE_URL}invite/${token}`;
      setLink(value);
      const didCopy = await copyLink(value);
      toast(didCopy ? "Invite link copied" : "Invite link created");
    } catch {
      toast("That invite link could not be created");
    } finally {
      setBusy(false);
    }
  };

  const pending = (invites ?? []).filter(
    (invite) => invite.usedAt === null && invite.expiresAt > Date.now(),
  );

  return (
    <Dialog
      open={room !== null}
      onOpenChange={close}
      title={shown ? `Share "${shown.name}"` : "Share room"}
      description="Anyone with the invite link joins with the role you choose. Links expire after 7 days."
      footer={
        <Button variant="secondary" onClick={() => close(false)}>
          Done
        </Button>
      }
    >
      <div className={styles.body}>
        <section className={styles.section} aria-label="Create an invite">
          <h3 className={styles.sectionTitle}>Invite</h3>
          <div className={styles.inviteForm}>
            <div className={styles.emailField}>
              <Input
                label="Email (optional)"
                type="email"
                inputMode="email"
                autoComplete="off"
                placeholder="teammate@studio.com"
                hint="Labels the invite. The link itself grants access — email delivery is not wired yet."
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <div className={styles.roleField}>
              <Select
                label="Role"
                value={role}
                onChange={(event) => setRoleState(event.target.value as InviteRole)}
                options={[
                  { value: "editor", label: "Editor" },
                  { value: "viewer", label: "Viewer" },
                ]}
              />
            </div>
          </div>
          <div className={styles.inviteActions}>
            <Button
              onClick={() => void createLink()}
              loading={busy}
              icon={<Link2 size={16} strokeWidth={1.5} aria-hidden="true" />}
            >
              Create invite link
            </Button>
          </div>
          {link ? (
            <div className={styles.linkRow}>
              <div className={styles.linkField}>
                <Input label="Invite link" value={link} readOnly onFocus={(e) => e.target.select()} />
              </div>
              <Button
                variant="secondary"
                onClick={() => void copyLink(link)}
                icon={
                  copied ? (
                    <Check size={16} strokeWidth={1.5} aria-hidden="true" />
                  ) : (
                    <Copy size={16} strokeWidth={1.5} aria-hidden="true" />
                  )
                }
              >
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
          ) : null}
        </section>

        {pending.length > 0 ? (
          <section className={styles.section} aria-label="Pending invites">
            <h3 className={styles.sectionTitle}>Pending invites</h3>
            <div className={styles.rows}>
              {pending.map((invite) => (
                <div key={invite.id} className={styles.row}>
                  {invite.email ? (
                    <Mail size={16} strokeWidth={1.5} aria-hidden="true" className={styles.rowIcon} />
                  ) : (
                    <Link2 size={16} strokeWidth={1.5} aria-hidden="true" className={styles.rowIcon} />
                  )}
                  <span className={styles.rowText}>
                    <span className={styles.rowTitle}>{invite.email ?? "Anyone with the link"}</span>
                    <span className={styles.rowSub}>Expires {dateFmt.format(invite.expiresAt)}</span>
                  </span>
                  <Pill>{invite.role === "editor" ? "Editor" : "Viewer"}</Pill>
                  <button
                    type="button"
                    className={styles.iconButton}
                    aria-label={`Revoke invite${invite.email ? ` for ${invite.email}` : ""}`}
                    title="Revoke invite"
                    onClick={() =>
                      revokeInvite({ inviteId: invite.id })
                        .then(() => toast("Invite revoked"))
                        .catch(() => toast("That invite could not be revoked"))
                    }
                  >
                    <X size={16} strokeWidth={1.5} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <section className={styles.section} aria-label="Members">
          <h3 className={styles.sectionTitle}>Members</h3>
          {members === undefined ? (
            <div className={styles.loading} role="status" aria-label="Loading members">
              <Skeleton variant="line" width="100%" />
              <Skeleton variant="line" width="84%" />
            </div>
          ) : (
            <div className={styles.rows}>
              {members.map((member) => (
                <div key={member.userId} className={styles.row}>
                  <Avatar name={member.name} size="sm" src={member.avatarUrl ?? undefined} />
                  <span className={styles.rowText}>
                    <span className={styles.rowTitle}>{member.name}</span>
                    <span className={styles.rowSub}>{member.email ?? "Member"}</span>
                  </span>
                  {member.role === "owner" ? (
                    <Pill tone="ink">Owner</Pill>
                  ) : confirmRemoveId === member.userId ? (
                    <span className={styles.confirmGroup}>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() =>
                          removeMember({ roomId: shown!.id, userId: member.userId })
                            .then(() => {
                              setConfirmRemoveId(null);
                              toast(`${member.name} removed`);
                            })
                            .catch(() => toast("That member could not be removed"))
                        }
                      >
                        Confirm remove
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setConfirmRemoveId(null)}>
                        Keep
                      </Button>
                    </span>
                  ) : (
                    <>
                      <div className={styles.roleSelect}>
                        <Select
                          label={`Role for ${member.name}`}
                          hideLabel
                          value={member.role}
                          onChange={(event) =>
                            setRole({
                              roomId: shown!.id,
                              userId: member.userId,
                              role: event.target.value as InviteRole,
                            })
                              .then(() => toast(`${member.name} is now an ${event.target.value}`))
                              .catch(() => toast("That role could not be changed"))
                          }
                          options={[
                            { value: "editor", label: "Editor" },
                            { value: "viewer", label: "Viewer" },
                          ]}
                        />
                      </div>
                      <button
                        type="button"
                        className={styles.iconButton}
                        aria-label={`Remove ${member.name}`}
                        title={`Remove ${member.name}`}
                        onClick={() => setConfirmRemoveId(member.userId)}
                      >
                        <Trash2 size={16} strokeWidth={1.5} aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </Dialog>
  );
}
