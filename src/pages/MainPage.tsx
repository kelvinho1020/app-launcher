import { useEffect, useState } from "react";
import { TileGrid } from "../components/TileGrid";
import { useLauncherStore } from "../store/launcherStore";

export function MainPage() {
	const { loadConfig, isLoaded, hotkey } = useLauncherStore();
	const [showShortcutHint, setShowShortcutHint] = useState(true);

	useEffect(() => {
		loadConfig();
	}, [loadConfig]);

	useEffect(() => {
		if (!showShortcutHint) return;
		const timer = setTimeout(() => setShowShortcutHint(false), 5000);
		return () => clearTimeout(timer);
	}, [showShortcutHint]);

	if (!isLoaded) {
		return (
			<div className="flex h-screen items-center justify-center bg-gray-900">
				<div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
			</div>
		);
	}

	return (
		<div className="flex flex-col h-screen bg-gray-900 text-white">
			{/* Top bar */}
			<div className="flex items-center justify-between px-6 py-3 border-b border-white/10 bg-gray-900/80 backdrop-blur-sm">
				<h1 className="text-white font-semibold text-lg">App Launcher</h1>
				<div className="flex items-center gap-4">
					{showShortcutHint && (
						<div className="flex items-center gap-2 text-sm text-white/50 animate-pulse">
							<kbd className="px-2 py-0.5 rounded bg-white/10 text-white/70 text-xs font-mono">
								{hotkey.toUpperCase()}
							</kbd>
							<span>to open quick launcher</span>
						</div>
					)}
				</div>
			</div>

			{/* Main content */}
			<TileGrid />
		</div>
	);
}
