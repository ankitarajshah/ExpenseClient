import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
} from "react";

const TAB_NAMES = ["pending", "completed", "later", "all"] as const;
type TabNames = (typeof TAB_NAMES)[number];

interface TabContextType {
  activeTab: TabNames;
  setActiveTab: (tab: TabNames) => void;
  page: { [key in TabNames]: number };
  setPage: (tab: TabNames, page: number) => void;
}

const TabContext = createContext<TabContextType | undefined>(undefined);

interface TabProviderProps {
  children: ReactNode;
}

export const TabProvider: React.FC<TabProviderProps> = ({ children }) => {
  // Unlike savedPage below, this used to trust localStorage's raw value with
  // no validation — a stale value from an older app version (or a manual
  // edit) that isn't one of the 4 known tab names would flow straight into
  // `pagination[activeTab]` in App.tsx, which is `undefined` for an unknown
  // key, and destructuring its fields throws, crashing to a white screen.
  const rawSavedTab = localStorage.getItem("activeTab");
  const savedTab: TabNames = (TAB_NAMES as readonly string[]).includes(
    rawSavedTab ?? ""
  )
    ? (rawSavedTab as TabNames)
    : "pending";

  const isValidSavedPage = (data: unknown): data is { [key in TabNames]: number } =>
    typeof data === "object" &&
    data !== null &&
    TAB_NAMES.every((key) => typeof (data as Record<string, unknown>)[key] === "number");

  // sessionStorage, not localStorage — keeps your place while switching tabs
  // during one visit (e.g. Pending page 2 stays put if you check Goals and
  // come back), but a fresh app start (new tab/window, or the previous one
  // closed) always begins on page 1 instead of resuming wherever a session
  // from days ago left off.
  const savedPage = (() => {
    try {
      const data = JSON.parse(sessionStorage.getItem("tabPages") || "{}");
      if (isValidSavedPage(data)) return data;
    } catch (error) {
      console.error("Error reading tabPages from sessionStorage", error);
    }
    return TAB_NAMES.reduce(
      (acc, tab) => ({ ...acc, [tab]: 1 }),
      {} as { [key in TabNames]: number }
    );
  })();

  const [activeTab, setActiveTab] = useState<TabNames>(savedTab);
  const [page, setPage] = useState<{ [key in TabNames]: number }>(savedPage);

  useEffect(() => {
    try {
      localStorage.setItem("activeTab", activeTab);
    } catch (error) {
      console.error("Error saving activeTab to localStorage", error);
    }
  }, [activeTab]);

  useEffect(() => {
    try {
      sessionStorage.setItem("tabPages", JSON.stringify(page));
    } catch (error) {
      console.error("Error saving tabPages to sessionStorage", error);
    }
  }, [page]);

  const changePage = (tab: TabNames, newPage: number) => {
    setPage((prevState) => ({
      ...prevState,
      [tab]: newPage,
    }));
  };

  return (
    <TabContext.Provider
      value={{ activeTab, setActiveTab, page, setPage: changePage }}
    >
      {children}
    </TabContext.Provider>
  );
};

export const useTab = (): TabContextType => {
  const context = useContext(TabContext);
  if (!context) {
    throw new Error("useTab must be used within a TabProvider");
  }
  return context;
};
