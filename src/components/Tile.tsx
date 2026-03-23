import { useState, useRef, useEffect } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AppTile, TileSize, TILE_SIZES } from "../types";

interface TileProps {
	tile: AppTile;
	isReadOnly?: boolean;
	onRemove?: (tileId: string) => void;
	onRename?: (tileId: string, name: string) => void;
	onResize?: (tileId: string, size: TileSize) => void;
	onMoveToGroup?: (tileId: string) => void;
	onClick?: (tile: AppTile) => void;
}

interface ContextMenu {
	x: number;
	y: number;
}

const SIZE_CLASSES: Record<TileSize, string> = {
	small: "col-span-1 row-span-1",
	medium: "col-span-2 row-span-1",
	large: "col-span-2 row-span-2",
};

export function Tile({
	tile,
	isReadOnly = false,
	onRemove,
	onRename,
	onResize,
	onMoveToGroup,
	onClick,
}: TileProps) {
	const [menu, setMenu] = useState<ContextMenu | null>(null);
	const [isRenaming, setIsRenaming] = useState(false);
	const [renameValue, setRenameValue] = useState(tile.name);
	const inputRef = useRef<HTMLInputElement>(null);
	const menuRef = useRef<HTMLDivElement>(null);

	const {
		attributes,
		listeners,
		setNodeRef,
		transform,
		transition,
		isDragging,
	} = useSortable({ id: tile.id, disabled: isReadOnly });

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
	};

	useEffect(() => {
		if (isRenaming && inputRef.current) {
			inputRef.current.focus();
			inputRef.current.select();
		}
	}, [isRenaming]);

	useEffect(() => {
		if (!menu) return;
		const handleClickOutside = (e: MouseEvent) => {
			if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
				setMenu(null);
			}
		};
		document.addEventListener("mousedown", handleClickOutside);
		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, [menu]);

	function handleContextMenu(e: React.MouseEvent) {
		if (isReadOnly) return;
		e.preventDefault();
		setMenu({ x: e.clientX, y: e.clientY });
	}

	function handleRenameSubmit() {
		const trimmed = renameValue.trim();
		if (trimmed && trimmed !== tile.name) {
			onRename?.(tile.id, trimmed);
		}
		setIsRenaming(false);
	}

	function handleClick(_e: React.MouseEvent) {
		if (isReadOnly) {
			onClick?.(tile);
		} else if (!isDragging) {
			// No-op for editor mode; launch is only in launcher mode
		}
	}

	const sizeClass = SIZE_CLASSES[tile.size];

	return (
		<>
			<div
				ref={setNodeRef}
				style={style}
				className={`
					${sizeClass}
					relative group rounded-lg
					bg-white/10 hover:bg-white/20
					border border-white/20 hover:border-white/40
					transition-all duration-150 cursor-pointer
					flex flex-col items-center justify-center gap-1 p-2
					select-none
					${isDragging ? "opacity-40 z-50 shadow-2xl scale-105" : ""}
					${isReadOnly ? "hover:scale-105" : ""}
				`}
				{...attributes}
				{...(!isReadOnly ? listeners : {})}
				onContextMenu={handleContextMenu}
				onClick={handleClick}
			>
				{tile.iconBase64 ? (
					<img
						src={`data:image/png;base64,${tile.iconBase64}`}
						alt={tile.name}
						className={`
							object-contain
							${tile.size === "large" ? "w-16 h-16" : "w-8 h-8"}
						`}
						draggable={false}
					/>
				) : (
					<div
						className={`
							rounded bg-white/20 flex items-center justify-center
							text-white/60 font-bold
							${tile.size === "large" ? "w-16 h-16 text-3xl" : "w-8 h-8 text-sm"}
						`}
					>
						{tile.name.charAt(0).toUpperCase()}
					</div>
				)}

				{isRenaming ? (
					<input
						ref={inputRef}
						value={renameValue}
						onChange={(e) => setRenameValue(e.target.value)}
						onBlur={handleRenameSubmit}
						onKeyDown={(e) => {
							if (e.key === "Enter") handleRenameSubmit();
							if (e.key === "Escape") {
								setRenameValue(tile.name);
								setIsRenaming(false);
							}
						}}
						className="
							w-full text-center text-xs text-white bg-transparent
							border-b border-white/60 outline-none
						"
						onClick={(e) => e.stopPropagation()}
					/>
				) : (
					<span className="text-white text-xs text-center leading-tight line-clamp-2 w-full">
						{tile.name}
					</span>
				)}
			</div>

			{menu && (
				<div
					ref={menuRef}
					className="
						fixed z-50 bg-gray-800 border border-gray-600
						rounded-lg shadow-xl py-1 min-w-[160px]
					"
					style={{ left: menu.x, top: menu.y }}
				>
					<button
						className="w-full text-left px-4 py-2 text-sm text-white hover:bg-gray-700"
						onClick={() => {
							setIsRenaming(true);
							setRenameValue(tile.name);
							setMenu(null);
						}}
					>
						Rename
					</button>
					<div className="border-t border-gray-600 my-1" />
					<div className="px-4 py-1 text-xs text-gray-400">Size</div>
					{(Object.keys(TILE_SIZES) as TileSize[]).map((size) => (
						<button
							key={size}
							className={`
								w-full text-left px-4 py-2 text-sm hover:bg-gray-700
								${tile.size === size ? "text-blue-400" : "text-white"}
							`}
							onClick={() => {
								onResize?.(tile.id, size);
								setMenu(null);
							}}
						>
							{tile.size === size ? "✓ " : "  "}
							{TILE_SIZES[size].label}
						</button>
					))}
					<div className="border-t border-gray-600 my-1" />
					{onMoveToGroup && (
						<button
							className="w-full text-left px-4 py-2 text-sm text-white hover:bg-gray-700"
							onClick={() => {
								onMoveToGroup(tile.id);
								setMenu(null);
							}}
						>
							Move to Group...
						</button>
					)}
					<button
						className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-gray-700"
						onClick={() => {
							onRemove?.(tile.id);
							setMenu(null);
						}}
					>
						Remove
					</button>
				</div>
			)}
		</>
	);
}
