import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { TileSize, TILE_SIZES } from "../types";

interface AddAppDialogProps {
	groupId: string;
	onAdd: (tile: {
		name: string;
		exePath: string;
		iconBase64?: string;
		size: TileSize;
	}) => void;
	onClose: () => void;
}

export function AddAppDialog({ groupId: _, onAdd, onClose }: AddAppDialogProps) {
	const [name, setName] = useState("");
	const [exePath, setExePath] = useState("");
	const [iconBase64, setIconBase64] = useState<string | undefined>();
	const [size, setSize] = useState<TileSize>("small");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState("");

	async function handleBrowse() {
		try {
			const selected = await open({
				multiple: false,
				filters: [{ name: "Executable", extensions: ["exe", "lnk"] }],
			});
			if (!selected || typeof selected !== "string") return;
			setExePath(selected);
			setError("");

			// Auto-fill name from filename
			const parts = selected.replace(/\\/g, "/").split("/");
			const fileName = parts[parts.length - 1];
			const nameWithoutExt = fileName.replace(/\.[^.]+$/, "");
			if (!name) setName(nameWithoutExt);

			// Extract icon
			setIsLoading(true);
			try {
				const icon = await invoke<string>("get_app_icon", {
					exePath: selected,
				});
				if (icon) setIconBase64(icon);
			} catch {
				// Icon extraction failed, continue without icon
			} finally {
				setIsLoading(false);
			}
		} catch {
			setError("Failed to open file picker");
		}
	}

	function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		if (!exePath) {
			setError("Please select an executable");
			return;
		}
		if (!name.trim()) {
			setError("Please enter a name");
			return;
		}
		onAdd({ name: name.trim(), exePath, iconBase64, size });
		onClose();
	}

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
			<div className="bg-gray-800 rounded-xl shadow-2xl w-[440px] border border-gray-600">
				<div className="flex items-center justify-between px-6 py-4 border-b border-gray-700">
					<h2 className="text-white font-semibold text-lg">Add Application</h2>
					<button
						onClick={onClose}
						className="text-gray-400 hover:text-white text-xl leading-none"
					>
						×
					</button>
				</div>

				<form onSubmit={handleSubmit} className="p-6 space-y-4">
					{/* Icon preview */}
					<div className="flex items-center gap-4">
						<div className="w-16 h-16 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center overflow-hidden flex-shrink-0">
							{isLoading ? (
								<div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
							) : iconBase64 ? (
								<img
									src={`data:image/png;base64,${iconBase64}`}
									alt="icon"
									className="w-12 h-12 object-contain"
								/>
							) : (
								<span className="text-white/40 text-2xl font-bold">
									{name.charAt(0)?.toUpperCase() || "?"}
								</span>
							)}
						</div>
						<div className="flex-1">
							<label className="block text-gray-400 text-sm mb-1">
								Executable
							</label>
							<div className="flex gap-2">
								<input
									type="text"
									value={exePath}
									readOnly
									placeholder="Select a .exe file..."
									className="
										flex-1 bg-gray-700 text-white text-sm rounded px-3 py-2
										border border-gray-600 outline-none placeholder-gray-500
									"
								/>
								<button
									type="button"
									onClick={handleBrowse}
									className="
										px-3 py-2 bg-blue-600 hover:bg-blue-500
										text-white text-sm rounded transition-colors
									"
								>
									Browse
								</button>
							</div>
						</div>
					</div>

					{/* Name */}
					<div>
						<label className="block text-gray-400 text-sm mb-1">
							Display Name
						</label>
						<input
							type="text"
							value={name}
							onChange={(e) => setName(e.target.value)}
							placeholder="App name..."
							className="
								w-full bg-gray-700 text-white text-sm rounded px-3 py-2
								border border-gray-600 outline-none placeholder-gray-500
								focus:border-blue-500
							"
						/>
					</div>

					{/* Size */}
					<div>
						<label className="block text-gray-400 text-sm mb-2">
							Tile Size
						</label>
						<div className="flex gap-2">
							{(Object.keys(TILE_SIZES) as TileSize[]).map((s) => (
								<button
									key={s}
									type="button"
									onClick={() => setSize(s)}
									className={`
										flex-1 py-2 rounded text-sm font-medium transition-colors
										${
											size === s
												? "bg-blue-600 text-white"
												: "bg-gray-700 text-gray-300 hover:bg-gray-600"
										}
									`}
								>
									{TILE_SIZES[s].label}
								</button>
							))}
						</div>
					</div>

					{error && (
						<p className="text-red-400 text-sm">{error}</p>
					)}

					{/* Actions */}
					<div className="flex gap-3 pt-2">
						<button
							type="button"
							onClick={onClose}
							className="
								flex-1 py-2 rounded bg-gray-700 text-gray-300
								hover:bg-gray-600 text-sm transition-colors
							"
						>
							Cancel
						</button>
						<button
							type="submit"
							disabled={!exePath || !name.trim()}
							className="
								flex-1 py-2 rounded bg-blue-600 text-white text-sm
								hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed
								transition-colors
							"
						>
							Add
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}
