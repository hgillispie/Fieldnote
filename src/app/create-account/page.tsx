import type { Metadata } from "next";
import Link from "next/link";
import { CreateAccountForm } from "@/components/account/CreateAccountForm";

export const metadata: Metadata = {
  title: "Create your account — Fieldnote",
  description:
    "Create a Fieldnote account to save your kit, keep track of orders, and get ready for whatever's ahead.",
};

export default function CreateAccountPage() {
  return (
    <main className="flex-1 bg-surface-alt">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col items-stretch gap-10 px-6 py-8 md:px-10 md:py-12 lg:flex-row lg:items-center lg:gap-16 lg:px-20 xl:gap-36">
        <section
          aria-label="The Fieldnote outdoors"
          className="flex w-full flex-col overflow-hidden rounded-md bg-primary lg:w-[512px] lg:shrink-0"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/create-account.png"
            alt=""
            width={512}
            height={472}
            className="aspect-[64/59] w-full object-cover"
          />
          <div className="flex flex-col gap-4 p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.11em] text-sand">
              Out there, together
            </p>
            <h2 className="font-display text-2xl font-medium text-surface">
              For the long way round.
            </h2>
            <p className="text-sm leading-normal text-sand">
              Good gear. A little guidance. More days outside.
              <br />
              Your next chapter starts here.
            </p>
            <div className="flex items-center gap-2 pt-2">
              <span aria-hidden="true" className="h-px w-6 bg-sand" />
              <p className="text-[10px] uppercase tracking-[0.05em] text-sand">
                Fieldnote / Built for the elements
              </p>
            </div>
          </div>
        </section>

        <section className="flex w-full flex-col gap-8 lg:max-w-[440px]">
          <div className="flex flex-col gap-3">
            <p className="text-xs font-semibold uppercase tracking-[0.11em] text-primary">
              Your Fieldnote account
            </p>
            <h1 className="font-display text-2xl font-medium text-ink">
              Create your account.
            </h1>
            <p className="text-sm leading-normal text-slate">
              Create an account to save your kit, keep track of orders, and get ready for
              whatever’s ahead.
            </p>
          </div>

          <CreateAccountForm />

          <div className="flex items-center gap-2 border-t border-sand pt-6 text-sm">
            <p className="text-slate">Already part of Fieldnote?</p>
            <Link
              href="/account"
              className="font-medium text-primary underline underline-offset-2 transition hover:text-accent"
            >
              Sign in
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
