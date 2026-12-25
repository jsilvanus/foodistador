import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import App from "./App";

function renderApp(initialEntry = "/") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <App />
    </MemoryRouter>,
  );
}

describe("Foodistador web", () => {
  it("renders the today plan and records a planned meal as eaten", async () => {
    renderApp();
    const user = userEvent.setup();

    expect(await screen.findByRole("heading", { name: "Tänään" })).toBeInTheDocument();
    const eatenButtons = await screen.findAllByRole("button", { name: "✓ Söimme tämän" });
    await user.click(eatenButtons[0]!);
    expect(await screen.findByText("Syöty")).toBeInTheDocument();
  });

  it("shows food catalogue and opens the create form", async () => {
    renderApp("/foods");
    const user = userEvent.setup();

    expect(await screen.findByRole("heading", { name: "Ruoka" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "+ Lisää ruoka" }));
    expect(await screen.findByRole("heading", { name: "Lisää ruoka" })).toBeInTheDocument();
  });
});
