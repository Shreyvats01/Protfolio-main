import type { Metadata } from "next";
import { ContactSection } from "@/components/contact-section";
import { PageHeader } from "@/components/page-header";
import { Container } from "@/components/primitives";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with Shrey Vats via email, GitHub, X, or LinkedIn.",
  alternates: {
    canonical: "/contact",
  },
};

export default function ContactPage() {
  return (
    <>
      <PageHeader
        eyebrow="Contact"
        title={
          <>
            Get in <em className="text-brand">touch.</em>
          </>
        }
        description={siteConfig.contactIntro}
      />

      <section aria-label="Ways to reach me" className="pb-24 sm:pb-32 lg:pb-40">
        <Container>
          <ContactSection />
        </Container>
      </section>
    </>
  );
}
