import type { Metadata } from "next";
import Link from "next/link";
import { CreateAccountForm } from "@/components/CreateAccountForm";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Create your account — Fieldnote",
  description:
    "Create a Fieldnote account to save your kit, keep track of orders, and get ready for whatever's ahead.",
};

export default function CreateAccountPage() {
  return (
    <main className="flex-1 bg-surface-alt">
      <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-6 py-12 md:px-20 lg:grid-cols-[512px_minmax(0,440px)] lg:justify-between lg:gap-36 xl:justify-start">
        <div className="mx-auto flex w-full max-w-lg flex-col overflow-hidden rounded-md bg-primary lg:mx-0 lg:max-w-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://api.builder.io/api/v1/image/assets/TEMP/c1f8411cfd85c4b0f04cb69acf58cfd570cfd308?width=1024"
            alt=""
            className="aspect-[64/59] w-full object-cover"
          />
          <div className="flex flex-col gap-4 p-8">
            <p className="text-xs font-semibold tracking-[0.1em] text-sand">OUT THERE, TOGETHER</p>
            <h2 className="font-display text-2xl font-medium text-surface">
              For the long way round.
            </h2>
            <p className="text-sm leading-normal text-sand">
              Good gear. A little guidance. More days outside.
              <br />
              Your next chapter starts here.
            </p>
            <div className="flex items-center gap-2 pt-2">
              <span className="h-px w-6 bg-sand" aria-hidden="true" />
              <p className="text-[10px] tracking-[0.05em] text-sand">
                FIELDNOTE / BUILT FOR THE ELEMENTS
              </p>
            </div>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-[440px] flex-col gap-8 lg:mx-0">
          <div className="flex flex-col gap-3">
            <p className="text-xs font-semibold tracking-[0.1em] text-primary">
              YOUR FIELDNOTE ACCOUNT
            </p>
            <h1 className="font-display text-2xl font-medium text-ink">Create your account.</h1>
            <p className="text-sm leading-normal text-slate">
              Create an account to save your kit, keep track of orders, and get ready for
              whatever’s ahead.
            </p>
          </div>

          <CreateAccountForm />

          <div className="flex items-center gap-2 border-t border-sand pt-6 text-sm">
            <p className="text-slate">Already part of Fieldnote?</p>
            <Link href="/account" className="font-medium text-primary underline underline-offset-2">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
