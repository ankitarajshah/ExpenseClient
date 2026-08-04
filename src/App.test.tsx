import React from "react";
import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { TabProvider } from "./contexts/TabContext";
import { ThemeProvider } from "./contexts/ThemeContext";

// The app fires network requests (transactions, categories, etc.) as soon as
// it mounts. Mock axios with an inline factory (rather than jest.mock("axios")
// automock) so Jest never has to parse axios's real ESM build, which CRA's
// default transformIgnorePatterns doesn't cover.
jest.mock("axios", () => ({
  __esModule: true,
  default: {
    get: jest.fn(() => Promise.resolve({ data: { success: false } })),
    put: jest.fn(() => Promise.resolve({ data: { success: false } })),
    post: jest.fn(() => Promise.resolve({ data: {} })),
    isAxiosError: jest.fn(() => false),
  },
}));

const renderApp = () =>
  render(
    <BrowserRouter>
      <ThemeProvider>
        <TabProvider>
          <App />
        </TabProvider>
      </ThemeProvider>
    </BrowserRouter>
  );

test("renders the app shell without crashing", () => {
  renderApp();

  // The nav brand is always rendered, regardless of backend availability.
  expect(screen.getByText(/DailyExp/i)).toBeInTheDocument();
});

test("renders the transaction status tabs", () => {
  renderApp();

  expect(screen.getByRole("link", { name: /^all$/i })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /^pending$/i })).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: /^completed$/i })
  ).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /^later$/i })).toBeInTheDocument();
});
