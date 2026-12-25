import { useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

import { ApiError, fieldErrors } from "@/api/client";
import { useSendMessage } from "@/api/hooks";
import { Section } from "@/components/ui/Section";
import { cn } from "@/lib/cn";

import type { SectionProps } from "./types";

const EMPTY = { name: "", email: "", subject: "", message: "", website: "" };

export function ContactSection({ data, id, title, eyebrow }: SectionProps) {
  const { t } = useTranslation();
  const [form, setForm] = useState(EMPTY);
  const mutation = useSendMessage();
  const sending = useRef(false);
  const { profile, social_links: socialLinks } = data;

  const serverErrors = fieldErrors(mutation.error);
  const throttled = mutation.error instanceof ApiError && mutation.error.status === 429;

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    // The button is only disabled on the next render, which a double click beats.
    if (sending.current) return;
    sending.current = true;
    mutation.mutate(form, {
      onSuccess: () => setForm(EMPTY),
      onSettled: () => {
        sending.current = false;
      },
    });
  }

  function update(field: keyof typeof EMPTY, value: string): void {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  return (
    <Section id={id} title={title} eyebrow={eyebrow}>
      <div className="grid gap-10 md:grid-cols-[1fr_1.3fr]">
        <div className="flex flex-col items-start gap-4">
          {profile.availability ? <p className="text-good">{profile.availability}</p> : null}

          <dl className="space-y-2 text-lg">
            {profile.email ? (
              <div className="flex gap-2">
                <dt className="text-muted">{t("common.email")}</dt>
                <dd>
                  <a
                    href={`mailto:${profile.email}`}
                    className="break-all text-brand underline underline-offset-4"
                  >
                    {profile.email}
                  </a>
                </dd>
              </div>
            ) : null}
            {profile.current_city || profile.country ? (
              <div className="flex gap-2">
                <dt className="text-muted">{t("common.location")}</dt>
                <dd className="text-ink">
                  {[profile.current_city, profile.country].filter(Boolean).join(", ")}
                </dd>
              </div>
            ) : null}
          </dl>

          {socialLinks.length > 0 ? (
            <ul className="flex flex-wrap gap-3 pt-2">
              {socialLinks.map((link) => (
                <li key={link.id}>
                  <a href={link.url} target="_blank" rel="noreferrer noopener" className="btn">
                    {link.platform}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <form
          onSubmit={handleSubmit}
          className="no-print space-y-4 rounded-panel bg-surface/90 p-5 border border-rule sm:p-7"
          noValidate
        >
          <Field
            id="contact-name"
            label={t("contact.name")}
            value={form.name}
            error={serverErrors["name"]}
            onChange={(value) => update("name", value)}
            required
          />
          <Field
            id="contact-email"
            label={t("contact.email")}
            type="email"
            value={form.email}
            error={serverErrors["email"]}
            onChange={(value) => update("email", value)}
            required
          />
          <Field
            id="contact-subject"
            label={t("contact.subject")}
            value={form.subject}
            error={serverErrors["subject"]}
            onChange={(value) => update("subject", value)}
          />
          <Field
            id="contact-message"
            label={t("contact.message")}
            value={form.message}
            error={serverErrors["message"]}
            onChange={(value) => update("message", value)}
            multiline
            required
          />

          {/* Honeypot: hidden from people and assistive tech, catnip for bots. */}
          <div aria-hidden="true" className="absolute -left-[9999px]">
            <label htmlFor="contact-website">Leave this field empty</label>
            <input
              id="contact-website"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={form.website}
              onChange={(event) => update("website", event.target.value)}
            />
          </div>

          <button type="submit" disabled={mutation.isPending} className="btn btn-sun">
            {mutation.isPending ? t("contact.sending") : t("contact.send")}
          </button>

          <div aria-live="polite" className="min-h-6">
            {mutation.isSuccess ? (
              <p className="font-semibold text-good">{t("contact.sent")}</p>
            ) : null}
            {mutation.isError ? (
              <p className="text-stop">{throttled ? t("contact.throttled") : t("contact.error")}</p>
            ) : null}
          </div>
        </form>
      </div>
    </Section>
  );
}

interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  error?: string | undefined;
  multiline?: boolean;
  required?: boolean;
}

function Field({
  id,
  label,
  value,
  onChange,
  type = "text",
  error,
  multiline = false,
  required = false,
}: FieldProps) {
  const inputClass = cn(
    "w-full rounded-lg border bg-canvas px-4 py-3 text-ink",
    "placeholder:text-faint focus:border-brand focus:outline-none",
    error ? "border-stop" : "border-rule",
  );

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block font-display font-medium">
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {multiline ? (
        <textarea
          id={id}
          rows={5}
          value={value}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => onChange(event.target.value)}
          className={inputClass}
        />
      ) : (
        <input
          id={id}
          type={type}
          value={value}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => onChange(event.target.value)}
          className={inputClass}
        />
      )}
      {error ? (
        <p id={`${id}-error`} className="text-sm font-semibold text-stop">
          {error}
        </p>
      ) : null}
    </div>
  );
}
