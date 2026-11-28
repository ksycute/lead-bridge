import {
  Briefcase,
  Building2,
  CalendarDays,
  Mail,
  MapPin,
  Phone,
  type LucideIcon,
} from "lucide-react";

/** The fixed text properties shown on a person page, in display order. */
export const PERSON_TEXT_FIELDS = [
  { name: "company", label: "회사", icon: Building2, type: "text" },
  { name: "title", label: "직함", icon: Briefcase, type: "text" },
  { name: "phone", label: "전화", icon: Phone, type: "tel" },
  { name: "email", label: "이메일", icon: Mail, type: "email" },
  { name: "firstMetPlace", label: "처음 만난 곳", icon: MapPin, type: "text" },
  { name: "firstMetDate", label: "처음 만난 날", icon: CalendarDays, type: "date" },
] as const satisfies readonly {
  name: string;
  label: string;
  icon: LucideIcon;
  type: string;
}[];
