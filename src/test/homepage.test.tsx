import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Hero, Services, AfricaExample, UaeSetup } from "@/components/site/Sections";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { navLinks } from "@/lib/site-navigation";
import { getEnquiryTopic, setEnquiryTopic } from "@/lib/enquiry-topic";

describe("homepage navigation and calls to action", () => {
  it("has exactly the three agreed navigation links", () => {
    expect(navLinks).toEqual([
      { href: "#services", label: "Services" },
      { href: "#uae-setup", label: "UAE Business Setup" },
      { href: "#contact", label: "Contact" },
    ]);
  });

  it("banner: payment button preselects Cross-border payments, UAE link goes to the UAE section", () => {
    setEnquiryTopic("");
    render(<Hero />);
    const payments = screen.getByRole("link", { name: /discuss your payment needs/i });
    expect(payments).toHaveAttribute("href", "#contact");
    fireEvent.click(payments);
    expect(getEnquiryTopic()).toBe("Cross-border payments");
    expect(screen.getByRole("link", { name: "Setting up a company in the UAE?" })).toHaveAttribute(
      "href",
      "#uae-setup",
    );
    expect(screen.queryByText(/see how we help/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/independent advice/i)).not.toBeInTheDocument();
  });

  it("UAE button preselects UAE Business Setup in the form", () => {
    setEnquiryTopic("");
    render(
      <>
        <UaeSetup />
        <EnquiryForm />
      </>,
    );
    const button = screen.getByRole("link", { name: /discuss your uae setup/i });
    expect(button).toHaveAttribute("href", "#contact");
    fireEvent.click(button);
    expect((screen.getByLabelText(/what can we help with/i) as HTMLSelectElement).value).toBe(
      "UAE Business Setup",
    );
  });

  it("renders the agreed services and short Africa example, and no removed sections", () => {
    render(
      <>
        <Services />
        <AfricaExample />
      </>,
    );
    expect(screen.getAllByRole("article")).toHaveLength(3);
    expect(screen.getByText("Collecting in local currencies across Africa?")).toBeInTheDocument();
    for (const gone of [/our approach/i, /who we work with/i, /why marketspan/i, /faq/i]) {
      expect(screen.queryByText(gone)).not.toBeInTheDocument();
    }
  });
});
