import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EnquiryForm } from "./EnquiryForm";
import {
  ENQUIRY_SUCCESS_MESSAGE,
  requestEnquiryTopic,
  submitEnquiry,
  type SubmitResult,
} from "@/lib/enquiry";

// Delivery and the spam timers are tested in src/lib/enquiry.test.ts; here we test what the
// form shows for each delivery outcome.
vi.mock("@/lib/enquiry", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/enquiry")>();
  return { ...actual, submitEnquiry: vi.fn(), checkSpam: vi.fn(() => null) };
});

const send = vi.mocked(submitEnquiry);

function type(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
function fillRequired() {
  type(/full name/i, "John Smith");
  type(/^email/i, "john@company.com");
  type(/company/i, "Acme FZ-LLC");
  type(/what can we help with/i, "cross-border-payments");
  type(/tell us a little about what you need/i, "We want to collect payments in East Africa.");
}
const submit = () => fireEvent.submit(screen.getByRole("form", { name: /enquiry form/i }));

describe("EnquiryForm", () => {
  beforeEach(() => {
    localStorage.clear();
    send.mockReset();
  });
  afterEach(() => vi.restoreAllMocks());

  it("shows placeholders without pre-filled values, and the agreed button text", () => {
    render(<EnquiryForm />);
    const name = screen.getByLabelText(/full name/i) as HTMLInputElement;
    const phone = screen.getByLabelText(/^phone number/i) as HTMLInputElement;
    expect(name).toHaveAttribute("placeholder", "John Smith");
    expect(phone).toHaveAttribute("placeholder", "+971 50 123 4567");
    expect(name.value).toBe("");
    expect(phone.value).toBe("");
    expect(screen.getByRole("button", { name: "Send enquiry" })).toBeInTheDocument();
  });

  it("submits without a phone number and shows the success message only after delivery", async () => {
    let finish!: (result: SubmitResult) => void;
    send.mockReturnValue(new Promise<SubmitResult>((resolve) => (finish = resolve)));
    render(<EnquiryForm />);
    fillRequired();
    submit();

    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    expect(screen.queryByText(ENQUIRY_SUCCESS_MESSAGE)).not.toBeInTheDocument();

    finish({ ok: true });
    expect(await screen.findByText(ENQUIRY_SUCCESS_MESSAGE)).toBeInTheDocument();
  });

  it("does not show the success message when delivery fails, and keeps what was typed", async () => {
    send.mockResolvedValue({ ok: false, reason: "network" });
    render(<EnquiryForm />);
    fillRequired();
    submit();

    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn.t send your enquiry/i);
    expect(screen.queryByText(ENQUIRY_SUCCESS_MESSAGE)).not.toBeInTheDocument();
    expect((screen.getByLabelText(/full name/i) as HTMLInputElement).value).toBe("John Smith");
  });

  it("requires a phone number when a callback is requested", async () => {
    render(<EnquiryForm />);
    fillRequired();
    fireEvent.click(screen.getByLabelText(/call me back/i));
    submit();

    expect(await screen.findByText(/add a phone number/i)).toBeInTheDocument();
    expect(send).not.toHaveBeenCalled();
  });

  it("accepts an international number with a callback request", async () => {
    send.mockResolvedValue({ ok: true });
    render(<EnquiryForm />);
    fillRequired();
    fireEvent.click(screen.getByLabelText(/call me back/i));
    type(/^phone number/i, "+44 20 7946 0958");
    submit();

    expect(await screen.findByText(ENQUIRY_SUCCESS_MESSAGE)).toBeInTheDocument();
    expect(send.mock.calls[0]?.[0]).toMatchObject({
      phone: "+44 20 7946 0958",
      callback_requested: true,
    });
  });

  it("shows the backend's field errors and allows only one request at a time", async () => {
    send.mockResolvedValue({
      ok: false,
      reason: "invalid",
      errors: { email: "Email already used." },
    });
    render(<EnquiryForm />);
    fillRequired();
    submit();
    submit();
    expect(await screen.findByText("Email already used.")).toBeInTheDocument();
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("offers the five enquiry topics and requires one before sending", async () => {
    render(<EnquiryForm />);
    const options = Array.from(
      (screen.getByLabelText(/what can we help with/i) as HTMLSelectElement).options,
    ).map((option) => option.value);
    expect(options).toEqual([
      "",
      "cross-border-payments",
      "choosing-a-payment-partner",
      "API-integration-planning",
      "UAE-business-setup",
      "Other",
    ]);
    type(/full name/i, "John Smith");
    type(/^email/i, "john@company.com");
    type(/tell us a little about what you need/i, "We want to collect payments in East Africa.");
    submit();
    expect(await screen.findByText("Please choose what we can help with")).toBeInTheDocument();
    expect(send).not.toHaveBeenCalled();
  });

  it("pre-selects the topic a page button asks for and lets the visitor change it", async () => {
    send.mockResolvedValue({ ok: true });
    render(<EnquiryForm />);
    const topic = screen.getByLabelText(/what can we help with/i) as HTMLSelectElement;
    act(() => requestEnquiryTopic("UAE-business-setup"));
    expect(topic.value).toBe("UAE-business-setup");
    act(() => requestEnquiryTopic("cross-border-payments"));
    expect(topic.value).toBe("cross-border-payments");

    type(/full name/i, "John Smith");
    type(/^email/i, "john@company.com");
    type(/tell us a little about what you need/i, "We want to collect payments in East Africa.");
    type(/what can we help with/i, "Other");
    submit();
    expect(await screen.findByText(ENQUIRY_SUCCESS_MESSAGE)).toBeInTheDocument();
    expect(send.mock.calls[0]?.[0]).toMatchObject({ topic: "Other" });
  });

  it("sends the API integration topic value when the visitor picks it", async () => {
    send.mockResolvedValue({ ok: true });
    render(<EnquiryForm />);
    fillRequired();
    type(/what can we help with/i, "API-integration-planning");
    submit();
    expect(await screen.findByText(ENQUIRY_SUCCESS_MESSAGE)).toBeInTheDocument();
    expect(send.mock.calls[0]?.[0]).toMatchObject({ topic: "API-integration-planning" });
  });

  it("sends without a company and with a personal email address", async () => {
    send.mockResolvedValue({ ok: true });
    render(<EnquiryForm />);
    type(/full name/i, "Amina Yusuf");
    type(/^email/i, "amina.yusuf@gmail.com");
    type(/what can we help with/i, "UAE-business-setup");
    type(/tell us a little about what you need/i, "I want to open a company in Dubai.");
    submit();
    expect(await screen.findByText(ENQUIRY_SUCCESS_MESSAGE)).toBeInTheDocument();
    expect(send.mock.calls[0]?.[0]).toMatchObject({ company: "", email: "amina.yusuf@gmail.com" });
  });

  it("shows a field's message as soon as the visitor leaves it, and clears it once fixed", () => {
    render(<EnquiryForm />);
    const email = screen.getByLabelText(/^email/i);
    fireEvent.change(email, { target: { value: "nope" } });
    fireEvent.blur(email);
    expect(screen.getByText("Enter a valid email address")).toBeInTheDocument();
    fireEvent.change(email, { target: { value: "john@company.com" } });
    expect(screen.queryByText("Enter a valid email address")).not.toBeInTheDocument();
  });

  it("keeps the hp_website honeypot hidden from people", () => {
    render(<EnquiryForm />);
    const hp = document.querySelector('input[name="hp_website"]');
    expect(hp).toHaveAttribute("tabindex", "-1");
    expect(hp?.closest("[aria-hidden]")).not.toBeNull();
  });
});
