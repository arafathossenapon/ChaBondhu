import { type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { validId } from "../marketplace/contracts";
import { FormField } from "../../shared/ui/form-field";

export function useLookup() {
  const [params, setParams] = useSearchParams();
  const id = params.get("id") ?? "";
  return { id, submit: (id: string) => setParams({ id }) };
}

export function Lookup({
  label,
  id,
  submit,
}: {
  label: string;
  id: string;
  submit: (id: string) => void;
}) {
  function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem(
      "id",
    ) as HTMLInputElement;
    const value = input.value.trim();
    if (!validId(value)) {
      input.setCustomValidity("Enter a positive ID up to 2,147,483,647.");
      input.reportValidity();
      return;
    }
    submit(String(Number(value)));
  }
  return (
    <form key={id} className="market-card space-y-3" onSubmit={lookup}>
      <FormField
        label={label}
        name="id"
        inputMode="numeric"
        required
        defaultValue={id}
        onChange={(event) => event.target.setCustomValidity("")}
      />
      <button className="button button-leaf">Look up</button>
    </form>
  );
}
