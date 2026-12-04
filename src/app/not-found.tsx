import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { ButtonArrow, buttonStyles } from "@/components/primitives";

export default function NotFound() {
  return (
    <PageHeader
      eyebrow="Error 404"
      title={
        <>
          Page not <em className="text-brand">found.</em>
        </>
      }
      description="The page or project you are looking for does not exist or has moved."
    >
      <div className="mt-12 flex flex-wrap gap-3 sm:mt-14">
        <Link href="/" className={buttonStyles({ size: "lg" })}>
          Back home
          <ButtonArrow />
        </Link>
        <Link
          href="/projects"
          className={buttonStyles({ variant: "secondary", size: "lg" })}
        >
          Browse projects
        </Link>
      </div>
    </PageHeader>
  );
}
