import * as z from "zod";

export const PHONE_REGEX = /^\+[1-9]\d{0,3}-[0-9]{4,15}$/;
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
export const EPIC_REGEX = /^[A-Z]{3,4}[0-9]{6,7}$/;
export const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export function todayISO(): string {
  return new Date().toISOString().split("T")[0];
}

export const customerSchema = z.object({
  customer_code: z.string().optional().or(z.literal("")),

  first_name: z
    .string()
    .transform((v) => v.trim())
    .pipe(z.string().min(1, "First name is required")),

  middle_name: z.string().optional().or(z.literal("")),

  last_name: z
    .string()
    .transform((v) => v.trim())
    .pipe(z.string().min(1, "Last name is required")),

  phone: z
    .string()
    .transform((v) => v.trim())
    .pipe(
      z
        .string()
        .min(1, "Phone number is required")
        .regex(PHONE_REGEX, "Use country code and number, e.g. +91-9876543210")
    ),

  whatsapp: z
    .string()
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v.trim() : v))
    .refine((v) => !v || v === "" || PHONE_REGEX.test(v), {
      message: "Use country code and number, e.g. +91-9876543210",
    }),

  email: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (v) => !v || v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()),
      { message: "Enter a valid email address" }
    ),

  date_of_birth: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (v) => {
        if (!v || v === "") return true;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
        const d = new Date(v);
        if (isNaN(d.getTime())) return false;
        return v <= todayISO();
      },
      { message: "Date of birth must be a valid past date" }
    ),

  gender: z.enum(["male", "female", "other", ""]).optional(),

  father_name: z.string().optional().or(z.literal("")),
  father_first_middle_name: z.string().optional().or(z.literal("")),
  father_surname: z.string().optional().or(z.literal("")),
  mother_name: z.string().optional().or(z.literal("")),
  mother_first_middle_name: z.string().optional().or(z.literal("")),
  mother_surname: z.string().optional().or(z.literal("")),
  marital_status: z.string().optional().or(z.literal("")),
  spouse_name: z.string().optional().or(z.literal("")),
  spouse_first_middle_name: z.string().optional().or(z.literal("")),
  spouse_surname: z.string().optional().or(z.literal("")),

  aadhaar_number: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (v) => {
        if (!v || v === "") return true;
        const digits = v.replace(/[\s-]/g, "");
        return /^[0-9]{12}$/.test(digits);
      },
      { message: "Aadhaar number must contain 12 digits" }
    ),

  pan_number: z
    .string()
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v.trim().toUpperCase() : v))
    .refine((v) => !v || v === "" || PAN_REGEX.test(v), {
      message: "Enter a valid PAN, e.g. ABCDE1234F",
    }),

  gst_number: z
    .string()
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v.trim().toUpperCase() : v))
    .refine((v) => !v || v === "" || GST_REGEX.test(v), {
      message: "Enter a valid 15-character GST number, e.g. 22AAAAA0000A1Z5",
    }),

  voter_id_number: z
    .string()
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v.trim().toUpperCase() : v))
    .refine((v) => !v || v === "" || EPIC_REGEX.test(v), {
      message: "Enter a valid Voter ID / EPIC number, e.g. ABC1234567",
    }),

  address: z
    .string()
    .transform((v) => v.trim())
    .pipe(z.string().min(1, "Address is required")),

  city: z.string().optional().or(z.literal("")),
  district: z.string().optional().or(z.literal("")),
  state: z.string().optional().or(z.literal("")),

  pincode: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (v) => {
        if (!v || v === "") return true;
        const digits = v.replace(/\D/g, "");
        return digits.length === 6;
      },
      { message: "PIN code must contain 6 digits" }
    ),

  post_office: z.string().optional().or(z.literal("")),
  country: z.string().optional().or(z.literal("")),
  photo_url: z.string().optional(),
  photo_source: z.string().optional(),

  original_language_name: z.string().optional().or(z.literal("")),

  assembly_constituency: z
    .string()
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v.trim() : "")),
  assembly_constituency_number: z
    .string()
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v.trim() : "")),
  electoral_part_number: z
    .string()
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v.trim() : "")),
  electoral_serial_number: z
    .string()
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v.trim() : "")),
  parliamentary_constituency: z
    .string()
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v.trim() : "")),
  parliamentary_constituency_number: z
    .string()
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v.trim() : "")),
  electoral_verification_status: z
    .enum(["unverified", "customer_confirmed", "officially_verified"])
    .default("unverified"),
  electoral_verified_at: z.string().nullable().optional(),

  status: z.enum(["active", "inactive", "lead"]),
});

export function parseDataUrlToBlob(
  dataUrl: string
): { blob: Blob; ext: string } | null {
  try {
    const parts = dataUrl.split(",");
    if (parts.length < 2) return null;
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
    const bstr = atob(parts[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    const ext =
      mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
    return { blob: new Blob([u8arr], { type: mime }), ext };
  } catch (err) {
    console.error("[parseDataUrlToBlob] Error:", err);
    return null;
  }
}
