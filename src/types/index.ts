export type TileSize = "small" | "medium" | "large";

export interface AppTile {
	id: string;
	name: string;
	exePath: string;
	iconBase64?: string;
	size: TileSize;
	groupId: string;
}

export interface TileGroup {
	id: string;
	name: string;
	order: number;
	tiles: AppTile[];
}

export interface LauncherConfig {
	groups: TileGroup[];
	hotkey: string;
	windowSize: { width: number; height: number };
}

export const TILE_SIZES: Record<TileSize, { cols: number; rows: number; label: string }> = {
	small: { cols: 1, rows: 1, label: "Small (1×1)" },
	medium: { cols: 2, rows: 1, label: "Medium (2×1)" },
	large: { cols: 2, rows: 2, label: "Large (2×2)" },
};
