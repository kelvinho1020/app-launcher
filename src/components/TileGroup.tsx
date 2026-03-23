import { useState, useRef, useEffect } from "react";
import {
	SortableContext,
	rectSortingStrategy,
} from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import { AppTile, TileSize } from "../types";
import { Tile } from "./Tile";

interface TileGroupProps {
	groupId: string;
	name: string;
	tiles: AppTile[];
	isReadOnly?: boolean;
	onRename?: (groupId: string, name: string) => void;
	onRemove?: (groupId: string) => void;
	onAddTile?: () => void;
	onRemoveTile?: (tileId: string) => void;
	onRenameTile?: (tileId: string, name: string) => void;
	onResizeTile?: (tileId: string, size: TileSize) => void;
	onMoveTile?: (tileId: string) => void;
	onTileClick?: (tile: AppTile) => void;
}

export function TileGroup({
	groupId,
	name,
	tiles,
	isReadOnly = false,
	onRename,
	onRemove,
	onAddTile,
	onRemoveTile,
	onRenameTile,
	onResizeTile,
	onMoveTile,
	onTileClick,
}: TileGroupProps) {
	const [isRenamingGroup, setIsRenamingGroup] = useState(false);
	const [renameValue, setRenameValue] = useState(name);
	const inputRef = useRef<HTMLInputElement>(null);

	const { setNodeRef } = useDroppable({ id: groupId });

	useEffect(() => {
		if (isRenamingGroup && inputRef.current) {
			inputRef.current.focus();
			inputRef.current.select();
		}
	}, [isRenamingGroup]);

	function handleGroupRenameSubmit() {
		const trimmed = renameValue.trim();
		if (trimmed && trimmed !== name) {
			onRename?.(groupId, trimmed);
		}
		setIsRenamingGroup(false);
	}

	return (
		<div className="mb-8">
			{/* Group header */}
			<div className="flex items-center gap-2 mb-3">
				{isRenamingGroup ? (
					<input
						ref={inputRef}
						value={renameValue}
						onChange={(e) => setRenameValue(e.target.value)}
						onBlur={handleGroupRenameSubmit}
						onKeyDown={(e) => {
							if (e.key === "Enter") handleGroupRenameSubmit();
							if (e.key === "Escape") {
								setRenameValue(name);
								setIsRenamingGroup(false);
							}
						}}
						className="
							bg-transparent text-white font-semibold text-base
							border-b border-white/60 outline-none
						"
					/>
				) : (
					<h3
						className={`
							text-white font-semibold text-base
							${!isReadOnly ? "cursor-pointer hover:text-blue-300" : ""}
						`}
						onDoubleClick={() => {
							if (!isReadOnly) {
								setIsRenamingGroup(true);
								setRenameValue(name);
							}
						}}
					>
						{name}
					</h3>
				)}

				{!isReadOnly && (
					<>
						<button
							onClick={onAddTile}
							className="
								text-white/40 hover:text-white text-sm
								px-2 py-0.5 rounded hover:bg-white/10
								transition-colors leading-none
							"
							title="Add app"
						>
							+ App
						</button>
						<button
							onClick={() => onRemove?.(groupId)}
							className="
								text-red-400/60 hover:text-red-400 text-sm
								px-2 py-0.5 rounded hover:bg-white/10
								transition-colors leading-none ml-auto
							"
							title="Remove group"
						>
							Remove Group
						</button>
					</>
				)}
			</div>

			{/* Tiles grid */}
			<div
				ref={setNodeRef}
				className="
					grid gap-2 min-h-[88px]
					p-2 rounded-lg
					border border-dashed border-transparent
					transition-colors
				"
				style={{
					gridTemplateColumns: "repeat(auto-fill, 80px)",
					gridAutoRows: "80px",
				}}
			>
				<SortableContext
					items={tiles.map((t) => t.id)}
					strategy={rectSortingStrategy}
				>
					{tiles.map((tile) => (
						<Tile
							key={tile.id}
							tile={tile}
							isReadOnly={isReadOnly}
							onRemove={onRemoveTile}
							onRename={onRenameTile}
							onResize={onResizeTile}
							onMoveToGroup={onMoveTile}
							onClick={onTileClick}
						/>
					))}
				</SortableContext>

				{tiles.length === 0 && !isReadOnly && (
					<div
						className="
							col-span-full row-span-full
							flex items-center justify-center
							text-white/30 text-sm italic
						"
					>
						Drop apps here or click "+ App"
					</div>
				)}
			</div>
		</div>
	);
}
