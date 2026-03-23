import { getCurrentWindow } from "@tauri-apps/api/window";
import { MainPage } from "./pages/MainPage";
import { LauncherWindow } from "./components/LauncherWindow";

const windowLabel = (() => {
	try {
		return getCurrentWindow().label;
	} catch {
		return "main";
	}
})();

function App() {
	if (windowLabel === "launcher") {
		return <LauncherWindow />;
	}
	return <MainPage />;
}

export default App;
