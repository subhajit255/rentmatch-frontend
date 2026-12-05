import { z } from "zod";

export const createMyPostSchema = z
  .object({
    subject: z
      .string()
      .trim()
      .min(3, "Please provide a brief title with at least 3 characters")
      .max(100, "Please keep the brief title within 100 characters"),

    about_post: z
      .string()
      .trim()
      .max(1000, "Description must be within 1000 characters")
      .optional()
      .default(""),

    property_type_object_id: z
      .string()
      .min(1, "Please select a property type"),

    preferred_suburbs: z
      .array(z.string().trim().min(1))
      .min(1, "Please add at least one preferred suburb"),

    start_price: z
      .union([z.string(), z.number()])
      .refine((v) => String(v).trim() !== "" && !isNaN(Number(v)) && Number(v) > 0, {
        message: "Please enter a valid minimum weekly budget",
      })
      .transform((v) => Number(v)),

    end_price: z
      .union([z.string(), z.number()])
      .refine((v) => String(v).trim() !== "" && !isNaN(Number(v)) && Number(v) > 0, {
        message: "Please enter a valid maximum weekly budget",
      })
      .transform((v) => Number(v)),

    bedrooms: z
      .union([z.string(), z.number()])
      .refine((v) => String(v).trim() !== "", {
        message: "Please select bedrooms",
      }),

    move_in_from: z
      .string()
      .trim()
      .min(1, "Please select a Move in from date"),

    move_in_by: z
      .string()
      .trim()
      .min(1, "Please select a Move in by date"),

    privacy_consent: z
      .boolean()
      .refine((v) => v === true, {
        message: "Please agree to the Privacy Policy before publishing",
      }),
  })
  .refine((data) => data.start_price <= data.end_price, {
    message: "Budget from must not be greater than Budget to",
    path: ["end_price"],
  })
  .refine(
    (data) => {
      if (!data.move_in_from || !data.move_in_by) return true;
      return new Date(data.move_in_by) >= new Date(data.move_in_from);
    },
    {
      message: "Move in by cannot be before Move in from",
      path: ["move_in_by"],
    }
  );
