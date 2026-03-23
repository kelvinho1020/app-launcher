import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import { AppTile, TileGroup, LauncherConfig, TileSize } from "../types";

let saveTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleSave(getState: () => LauncherState) {
	if (saveTimer) clearTimeout(saveTimer);
	saveTimer = setTimeout(async () => {
		const state = getState();
		const config: LauncherConfig = {
			groups: state.groups,
			hotkey: state.hotkey,
			windowSize: state.windowSize,
		};
		try {
			await invoke("save_config", { config: JSON.stringify(config) });
		} catch (err) {
			console.error("Failed to save config:", err);
		}
	}, 500);
}

function generateId(): string {
	return Math.random().toString(36).slice(2, 11);
}

export interface LauncherState {
	groups: TileGroup[];
	hotkey: string;
	windowSize: { width: number; height: number };
	isLoaded: boolean;

	loadConfig: () => Promise<void>;

	addGroup: (name: string) => void;
	removeGroup: (groupId: string) => void;
	renameGroup: (groupId: string, name: string) => void;
	reorderGroups: (groups: TileGroup[]) => void;

	addTile: (groupId: string, tile: Omit<AppTile, "id" | "groupId">) => void;
	removeTile: (tileId: string) => void;
	updateTile: (tileId: string, updates: Partial<Omit<AppTile, "id">>) => void;
	moveTile: (tileId: string, toGroupId: string, toIndex: number) => void;
	reorderTiles: (groupId: string, tiles: AppTile[]) => void;
	updateTileSize: (tileId: string, size: TileSize) => void;
}

export const useLauncherStore = create<LauncherState>((set, _get) => ({
	groups: [],
	hotkey: "ctrl+space",
	windowSize: { width: 1100, height: 750 },
	isLoaded: false,

	loadConfig: async () => {
		try {
			const raw = await invoke<string>("load_config");
			if (raw) {
				const config = JSON.parse(raw) as LauncherConfig;
				set({
					groups: config.groups ?? [],
					hotkey: config.hotkey ?? "ctrl+space",
					windowSize: config.windowSize ?? { width: 1100, height: 750 },
					isLoaded: true,
				});
			} else {
				// Default: one empty group
				set({
					groups: [
						{
							id: generateId(),
							name: "General",
							order: 0,
							tiles: [],
						},
					],
					isLoaded: true,
				});
			}
		} catch {
			set({ isLoaded: true });
		}
	},

	addGroup: (name) => {
		set((state) => {
			const newGroup: TileGroup = {
				id: generateId(),
				name,
				order: state.groups.length,
				tiles: [],
			};
			const groups = [...state.groups, newGroup];
			scheduleSave(() => ({ ...state, groups }));
			return { groups };
		});
	},

	removeGroup: (groupId) => {
		set((state) => {
			const groups = state.groups.filter((g) => g.id !== groupId);
			scheduleSave(() => ({ ...state, groups }));
			return { groups };
		});
	},

	renameGroup: (groupId, name) => {
		set((state) => {
			const groups = state.groups.map((g) =>
				g.id === groupId ? { ...g, name } : g
			);
			scheduleSave(() => ({ ...state, groups }));
			return { groups };
		});
	},

	reorderGroups: (groups) => {
		set((state) => {
			scheduleSave(() => ({ ...state, groups }));
			return { groups };
		});
	},

	addTile: (groupId, tile) => {
		set((state) => {
			const newTile: AppTile = { ...tile, id: generateId(), groupId };
			const groups = state.groups.map((g) =>
				g.id === groupId
					? { ...g, tiles: [...g.tiles, newTile] }
					: g
			);
			scheduleSave(() => ({ ...state, groups }));
			return { groups };
		});
	},

	removeTile: (tileId) => {
		set((state) => {
			const groups = state.groups.map((g) => ({
				...g,
				tiles: g.tiles.filter((t) => t.id !== tileId),
			}));
			scheduleSave(() => ({ ...state, groups }));
			return { groups };
		});
	},

	updateTile: (tileId, updates) => {
		set((state) => {
			const groups = state.groups.map((g) => ({
				...g,
				tiles: g.tiles.map((t) =>
					t.id === tileId ? { ...t, ...updates } : t
				),
			}));
			scheduleSave(() => ({ ...state, groups }));
			return { groups };
		});
	},

	updateTileSize: (tileId, size) => {
		set((state) => {
			const groups = state.groups.map((g) => ({
				...g,
				tiles: g.tiles.map((t) =>
					t.id === tileId ? { ...t, size } : t
				),
			}));
			scheduleSave(() => ({ ...state, groups }));
			return { groups };
		});
	},

	moveTile: (tileId, toGroupId, toIndex) => {
		set((state) => {
			let tile: AppTile | undefined;
			const groups = state.groups.map((g) => {
				const found = g.tiles.find((t) => t.id === tileId);
				if (found) {
					tile = { ...found, groupId: toGroupId };
					return { ...g, tiles: g.tiles.filter((t) => t.id !== tileId) };
				}
				return g;
			});
			if (!tile) return {};
			const movedTile = tile;
			const finalGroups = groups.map((g) => {
				if (g.id !== toGroupId) return g;
				const tiles = [...g.tiles];
				tiles.splice(toIndex, 0, movedTile);
				return { ...g, tiles };
			});
			scheduleSave(() => ({ ...state, groups: finalGroups }));
			return { groups: finalGroups };
		});
	},

	reorderTiles: (groupId, tiles) => {
		set((state) => {
			const groups = state.groups.map((g) =>
				g.id === groupId ? { ...g, tiles } : g
			);
			scheduleSave(() => ({ ...state, groups }));
			return { groups };
		});
	},
}));

// Derived selector
export const useAllTiles = (): AppTile[] => {
	const groups = useLauncherStore((s) => s.groups);
	return groups.flatMap((g) => g.tiles);
};
