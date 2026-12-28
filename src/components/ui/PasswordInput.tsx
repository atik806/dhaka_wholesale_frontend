"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "./Input";

type PasswordInputProps = Omit<React.ComponentProps<typeof Input>, "type" | "trailingIcon">;

/** Password field with a show/hide button. */
export function PasswordInput(props: PasswordInputProps) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <Input
      {...props}
      type={shown ? "text" : "password"}
      trailingIcon={
        <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? "Hide password" : "Show password"} aria-pressed={shown} className="-mr-2 flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:text-fg">
          <Icon key={String(shown)} className="pop h-[18px] w-[18px]" />
        </button>
      }
    />
  );
}
