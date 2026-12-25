import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import type { Portfolio } from "@/api/types";

/** What a section is called: the label set in the admin, or else the built-in one. */
export function useSectionTitle(data: Portfolio | undefined): (key: string) => string {
  const { t } = useTranslation();
  const sections = data?.settings.sections;
  return useCallback(
    (key) =>
      sections?.find((entry) => entry.key === key)?.label ||
      t(`sections.${key}`, { defaultValue: key }),
    [sections, t],
  );
}
