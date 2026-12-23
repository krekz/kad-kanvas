import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { RsvpFields } from "./RsvpFields";
import { RsvpFormError } from "./RsvpFormError";
import { RsvpFormLoading } from "./RsvpFormLoading";
import { RsvpFormSubmitted } from "./RsvpFormSubmitted";
import {
  fetchOwnRsvp,
  invalidateQueries,
  RSVP_SUBMIT_FAILED,
  submitRsvp,
  type OwnRsvp,
} from "@/lib/api/queries";
import type { RsvpConfig } from "@/lib/types";

const FORM_DEFAULTS = {
  attending: false,
  guestName: "",
  message: undefined as string | undefined,
  pax: 1,
  phone: "",
};

function rsvpFormValuesFromOwn(own: OwnRsvp) {
  return {
    attending: own.attending,
    guestName: own.guestName,
    message: own.message ?? undefined,
    pax: own.attending ? own.pax : 1,
    phone: own.phone ?? "",
  };
}

export function RsvpForm({
  rsvpConfig,
  cardId,
}: {
  rsvpConfig?: RsvpConfig | null | undefined;
  cardId?: string | undefined;
}) {
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const lookup = useQuery({
    queryKey: ["rsvp-mine", cardId],
    enabled: !!cardId,
    retry: false,
    queryFn: () => fetchOwnRsvp(cardId ?? ""),
  });
  const lookupState = !cardId
    ? "ready"
    : lookup.isPending
      ? "loading"
      : lookup.isError
        ? "error"
        : "ready";

  const queryClient = useQueryClient();
  const submitMutation = useMutation({
    mutationFn: (value: typeof FORM_DEFAULTS) => {
      if (!cardId) throw new Error(RSVP_SUBMIT_FAILED);
      return submitRsvp({ cardId, editId, value });
    },
    onSuccess: (savedId) => {
      invalidateQueries(queryClient, ["rsvp-mine", cardId]);
      setEditId(savedId);
      setSubmitted(true);
    },
    onError: (e) => {
      setFormError(e instanceof Error ? e.message : RSVP_SUBMIT_FAILED);
    },
  });

  const form = useForm({
    defaultValues: FORM_DEFAULTS,
    onSubmit: async ({ value }) => {
      if (!cardId || lookupState !== "ready") return;
      setFormError(null);
      await submitMutation.mutateAsync(value).catch(() => undefined);
    },
  });

  const own = lookup.data;
  const [seededOwnId, setSeededOwnId] = useState<string | null>(null);
  if (own && own.id !== seededOwnId) {
    setSeededOwnId(own.id);
    setEditId(own.id);
    form.reset(rsvpFormValuesFromOwn(own), { keepDefaultValues: true });
  }

  if (lookupState === "loading") {
    return <RsvpFormLoading />;
  }
  if (lookupState === "error") {
    return (
      <RsvpFormError
        message={formError ?? "We couldn't load your RSVP. Please try again."}
        onRetry={() => {
          setFormError(null);
          void lookup.refetch();
        }}
      />
    );
  }
  if (submitted) {
    return <RsvpFormSubmitted onEdit={() => setSubmitted(false)} />;
  }

  return (
    <RsvpFields
      cardId={cardId}
      form={form}
      formError={formError}
      rsvpConfig={rsvpConfig}
    />
  );
}
