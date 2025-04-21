import { useTheme } from "../contexts/ThemeContext";

const ThemeToggle = () => {
  const { darkMode, toggleTheme } = useTheme();

  return (
    <button onClick={toggleTheme} className="btn btn-outline-primary ms-2">
      {darkMode ? "Light" : "Dark"} Mode
    </button>
  );
};

export default ThemeToggle;
