import { useForm } from "@tanstack/react-form";
import type {
  FormAsyncValidateOrFn,
  FormValidateOrFn,
} from "@tanstack/react-form";
import { z } from "zod";

export const MAX_PAX = 10;
export const paxSchema = z
  .number()
  .int()
  .min(1, "At least 1 guest required")
  .max(MAX_PAX, `Maximum ${MAX_PAX} pax only`);

type RsvpFormValues = {
  attending: boolean;
  guestName: string;
  message: string | undefined;
  pax: number;
  phone: string;
};

export type RsvpFormInstance = ReturnType<
  typeof useForm<
    RsvpFormValues,
    FormValidateOrFn<RsvpFormValues> | undefined,
    FormValidateOrFn<RsvpFormValues> | undefined,
    FormAsyncValidateOrFn<RsvpFormValues> | undefined,
    FormValidateOrFn<RsvpFormValues> | undefined,
    FormAsyncValidateOrFn<RsvpFormValues> | undefined,
    FormValidateOrFn<RsvpFormValues> | undefined,
    FormAsyncValidateOrFn<RsvpFormValues> | undefined,
    FormValidateOrFn<RsvpFormValues> | undefined,
    FormAsyncValidateOrFn<RsvpFormValues> | undefined,
    FormAsyncValidateOrFn<RsvpFormValues> | undefined,
    unknown
  >
>;
