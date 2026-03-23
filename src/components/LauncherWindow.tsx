import { useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { AppTile } from "../types";
import { useLauncherStore } from "../store/launcherStore";

export function LauncherWindow() {
	const { groups, isLoaded, loadConfig } = useLauncherStore();
	const panelRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		loadConfig();
	}, [loadConfig]);

	useEffect(() => {
		async function handleKeyDown(e: KeyboardEvent) {
			if (e.key === "Escape") {
				await getCurrentWindow().hide();
			}
		}
		document.addEventListener("keydown", handleKeyDown);
		return () => document.removeEventListener("keydown", handleKeyDown);
	}, []);

	useEffect(() => {
		function handleMouseDown(e: MouseEvent) {
			if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
				getCurrentWindow().hide();
			}
		}
		document.addEventListener("mousedown", handleMouseDown);
		return () => document.removeEventListener("mousedown", handleMouseDown);
	}, []);

	async function handleTileClick(tile: AppTile) {
		try {
			await invoke("launch_app", { exePath: tile.exePath });
		} catch (err) {
			console.error("Failed to launch:", err);
		}
		await getCurrentWindow().hide();
	}

	const allTiles = groups.flatMap((g) => g.tiles);

	return (
		<div className="fixed inset-0 flex items-center justify-center">
			<div
				ref={panelRef}
				className="
					bg-gray-900/95 backdrop-blur-md
					rounded-2xl border border-white/20
					shadow-2xl
					w-[680px] max-h-[520px]
					flex flex-col
					overflow-hidden
				"
			>
				{/* Header */}
				<div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
					<span className="text-white/60 text-sm font-medium">
						Quick Launcher
					</span>
					<span className="text-white/30 text-xs">Esc to close</span>
				</div>

				{/* Content */}
				<div className="overflow-y-auto p-4">
					{!isLoaded ? (
						<div className="flex items-center justify-center h-32">
							<div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
						</div>
					) : allTiles.length === 0 ? (
						<div className="flex items-center justify-center h-32 text-white/30 text-sm">
							No apps added yet. Open the main window to add apps.
						</div>
					) : (
						<div className="space-y-4">
							{groups
								.filter((g) => g.tiles.length > 0)
								.map((group) => (
									<div key={group.id}>
										<div className="text-white/40 text-xs mb-2 px-1">
											{group.name}
										</div>
										<div
											className="grid gap-2"
											style={{
												gridTemplateColumns:
													"repeat(auto-fill, 80px)",
												gridAutoRows: "80px",
											}}
										>
											{group.tiles.map((tile) => (
												<LauncherTile
													key={tile.id}
													tile={tile}
													onClick={handleTileClick}
												/>
											))}
										</div>
									</div>
								))}
						</div>
					)}
				</div>
			</div>
		</div>
	);
}

interface LauncherTileProps {
	tile: AppTile;
	onClick: (tile: AppTile) => void;
}

const SIZE_CLASSES = {
	small: "col-span-1 row-span-1",
	medium: "col-span-2 row-span-1",
	large: "col-span-2 row-span-2",
};

function LauncherTile({ tile, onClick }: LauncherTileProps) {
	return (
		<button
			className={`
				${SIZE_CLASSES[tile.size]}
				rounded-lg bg-white/10 hover:bg-white/20
				border border-white/20 hover:border-white/40
				transition-all duration-150 hover:scale-105
				flex flex-col items-center justify-center gap-1 p-2
				cursor-pointer group
			`}
			onClick={() => onClick(tile)}
		>
			{tile.iconBase64 ? (
				<img
					src={`data:image/png;base64,${tile.iconBase64}`}
					alt={tile.name}
					className={`
						object-contain
						${tile.size === "large" ? "w-12 h-12" : "w-8 h-8"}
					`}
				/>
			) : (
				<div
					className={`
						rounded bg-white/20 flex items-center justify-center
						text-white/60 font-bold
						${tile.size === "large" ? "w-12 h-12 text-2xl" : "w-8 h-8 text-sm"}
					`}
				>
					{tile.name.charAt(0).toUpperCase()}
				</div>
			)}
			<span className="text-white text-xs text-center leading-tight line-clamp-2 w-full">
				{tile.name}
			</span>
		</button>
	);
}
