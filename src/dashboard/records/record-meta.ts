import type { IconSvgElement } from "@hugeicons/react";
import {
  Agreement02Icon,
  Alert02Icon,
  Certificate01Icon,
  ClipboardIcon,
  DropletIcon,
  File01Icon,
  PillIcon,
  StethoscopeIcon,
  UserAccountIcon,
  VaccineIcon,
} from "@hugeicons/core-free-icons";

const TYPE_ICON: Record<string, IconSvgElement> = {
  "Blood Test Result": DropletIcon,
  "Vaccination History": VaccineIcon,
  Prescription: PillIcon,
  "Allergy Record": Alert02Icon,
  "Medical Certificate": Certificate01Icon,
  "Medical Record": StethoscopeIcon,
  "General Check-up": ClipboardIcon,
  "Record Release Form": Agreement02Icon,
  "Patient Information Form": UserAccountIcon,
};

export function iconForRecordType(type: string): IconSvgElement {
  return TYPE_ICON[type] || File01Icon;
}

export function formatRecordDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

export function formatRecordDateTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

