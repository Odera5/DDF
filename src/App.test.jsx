import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import App from "./App";
import { useClinicStore } from "./useClinicStore";
import { loadClinicStore } from "./clinicStore";

const PRODUCT_STORE_KEY = "hdb-react-product-store";

describe("App", () => {
  function formatLabel(offset = 0) {
    const date = new Date();
    date.setDate(date.getDate() + offset);

    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(date);
  }

  async function renderApp(initialRoute = "/") {
    render(
      <MemoryRouter initialEntries={[initialRoute]}>
        <App />
      </MemoryRouter>
    );

    await act(async () => {
      vi.advanceTimersByTime(220);
    });

    vi.useRealTimers();
    const user = userEvent.setup();

    return { user };
  }

  const initialState = useClinicStore.getState();

  beforeEach(() => {
    vi.useFakeTimers();
    useClinicStore.setState({ ...initialState, clinicStore: loadClinicStore() }, true);
  });

  it("opens the routed patients workspace after hydration", async () => {
    await renderApp("/patients");

    expect(screen.getByRole("heading", { name: /people and care context/i })).toBeInTheDocument();
  });

  it("shows validation errors when creating a patient with missing required fields", async () => {
    const { user } = await renderApp();

    await user.click(screen.getByRole("button", { name: /new patient/i }));
    const dialog = screen.getByRole("dialog", { name: /create patient/i });
    const modal = within(dialog);

    await user.clear(modal.getByLabelText(/full name/i));
    await user.clear(modal.getByLabelText(/patient id/i));
    await user.clear(modal.getByLabelText(/^phone$/i));
    await user.clear(modal.getByLabelText(/^email$/i));
    await user.click(modal.getByRole("button", { name: /create patient/i }));

    expect(modal.getByText(/full name is required/i)).toBeInTheDocument();
    expect(modal.getByText(/patient id is required/i)).toBeInTheDocument();
    expect(modal.getByText(/phone number is required/i)).toBeInTheDocument();
    expect(modal.getByText(/email is required/i)).toBeInTheDocument();
  });

  it("closes the appointment modal when escape is pressed", async () => {
    const { user } = await renderApp("/calendar");

    await user.click(screen.getByRole("button", { name: /new appointment/i }));
    expect(screen.getByRole("heading", { name: /schedule appointment/i })).toBeInTheDocument();

    await user.keyboard("{Escape}");

    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: /schedule appointment/i })).not.toBeInTheDocument();
    });
  });

  it("starts a session and logs note activity for the active patient", async () => {
    const { user } = await renderApp();

    await user.click(screen.getByRole("button", { name: /start session/i }));

    let sessionStrip;
    await waitFor(() => {
      sessionStrip = screen.getByText("Active Session").closest("section");
      expect(sessionStrip).toBeInTheDocument();
    });
    expect(within(sessionStrip).getByText(/session opened from the right panel/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/new clinical note/i), "Patient tolerated cleaning well.");
    await user.click(screen.getByRole("button", { name: /save note/i }));

    const savedEvents = await screen.findAllByText(/saved a clinical note/i);
    expect(savedEvents.length).toBeGreaterThan(0);
  }, 15000);

  it("restores an active session from the clinic store on load", async () => {
    window.localStorage.setItem(
      PRODUCT_STORE_KEY,
      JSON.stringify({
        activeSession: {
          patientKey: "amaka",
          patientName: "Amaka Osei",
          chair: "Chair 2",
          startedAt: "9:15 AM",
          events: [
            {
              id: "session-seeded",
              label: "Session restored from clinic store",
              time: "9:16 AM",
            },
          ],
        },
      }),
    );

    await renderApp();

    const sessionHeading = screen.getByText("Active Session");
    const sessionStrip = sessionHeading.closest("section");

    expect(sessionHeading).toBeInTheDocument();
    expect(within(sessionStrip).getByText("Amaka Osei")).toBeInTheDocument();
    expect(within(sessionStrip).getByText(/session restored from clinic store/i)).toBeInTheDocument();
  });

  it("navigates the dashboard schedule by date", async () => {
    const { user } = await renderApp();
    const todayLabel = formatLabel(0);
    const nextLabel = formatLabel(1);
    const scheduleHeader = screen.getByText(/today's schedule/i).parentElement;

    expect(within(scheduleHeader).getByRole("button", { name: todayLabel })).toBeInTheDocument();
    expect(screen.getByText(/check-up & cleaning/i)).toBeInTheDocument();

    await user.click(within(scheduleHeader).getByRole("button", { name: /^next$/i }));

    expect(within(scheduleHeader).getByRole("button", { name: nextLabel })).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`no appointments for this chair on ${nextLabel}`, "i"))).toBeInTheDocument();
  });

  it("adds a treatment plan item from the patient panel", async () => {
    const { user } = await renderApp();

    await user.click(screen.getByRole("button", { name: /treatment plan/i }));
    await user.click(screen.getByRole("button", { name: /\+ add procedure/i }));
    await user.clear(screen.getByPlaceholderText(/procedure/i));
    await user.type(screen.getByPlaceholderText(/procedure/i), "Retainer review");
    await user.clear(screen.getByPlaceholderText(/n35,000/i));
    await user.type(screen.getByPlaceholderText(/n35,000/i), "N12,000");
    await user.click(screen.getByRole("button", { name: /save procedure/i }));

    await waitFor(() => {
      expect(screen.getAllByText(/retainer review/i).length).toBeGreaterThan(0);
    });
  }, 15000);

  it("records a payment from the billing tab", async () => {
    const { user } = await renderApp();
    
    // There is no longer a sidebar 'billing' button, so we can directly query the tab
    const billingTab = screen.getByRole("button", { name: /^billing$/i });

    await user.click(billingTab);
    await user.type(screen.getByPlaceholderText(/amount e.g. n20,000/i), "N5,000");
    await user.type(screen.getByPlaceholderText(/payment note/i), "Deposit payment");
    await user.click(screen.getByRole("button", { name: /record payment/i }));

    await waitFor(() => {
      expect(screen.getByText(/deposit payment/i)).toBeInTheDocument();
    });
  });

  it("appends a dictated note draft when dictation is triggered", async () => {
    const { user } = await renderApp();

    await user.click(screen.getByRole("button", { name: /start session/i }));

    const noteInput = screen.getByLabelText(/new clinical note/i);
    expect(noteInput).toHaveValue("");

    await user.click(screen.getByRole("button", { name: /dictate note/i }));

    expect(noteInput.value).toContain("[Voice note");
  });
});
