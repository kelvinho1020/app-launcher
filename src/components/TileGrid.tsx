import { useState } from "react";
import {
	DndContext,
	DragEndEvent,
	DragOverEvent,
	DragStartEvent,
	PointerSensor,
	useSensor,
	useSensors,
	closestCenter,
	DragOverlay,
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { AppTile, TileGroup } from "../types";
import { TileGroup as TileGroupComponent } from "./TileGroup";
import { AddAppDialog } from "./AddAppDialog";
import { MoveToGroupDialog } from "./MoveToGroupDialog";
import { useLauncherStore } from "../store/launcherStore";
import { Tile } from "./Tile";

export function TileGrid() {
	const {
		groups,
		addGroup,
		removeGroup,
		renameGroup,
		addTile,
		removeTile,
		updateTile,
		updateTileSize,
		moveTile,
		reorderTiles,
	} = useLauncherStore();

	const [activeId, setActiveId] = useState<string | null>(null);
	const [addDialogGroupId, setAddDialogGroupId] = useState<string | null>(null);
	const [movingTileId, setMovingTileId] = useState<string | null>(null);

	const sensors = useSensors(
		useSensor(PointerSensor, {
			activationConstraint: { distance: 8 },
		})
	);

	function findGroupForTile(tileId: string): TileGroup | undefined {
		return groups.find((g) => g.tiles.some((t) => t.id === tileId));
	}

	function findActiveTile(): AppTile | undefined {
		if (!activeId) return undefined;
		for (const group of groups) {
			const tile = group.tiles.find((t) => t.id === activeId);
			if (tile) return tile;
		}
		return undefined;
	}

	function handleDragStart({ active }: DragStartEvent) {
		setActiveId(active.id as string);
	}

	function handleDragOver({ active, over }: DragOverEvent) {
		if (!over) return;
		const activeGroup = findGroupForTile(active.id as string);
		if (!activeGroup) return;

		const overGroupId = groups.find((g) => g.id === over.id)?.id;
		if (overGroupId && overGroupId !== activeGroup.id) {
			// Moving to a different group via droppable container
			const tile = activeGroup.tiles.find((t) => t.id === active.id);
			if (!tile) return;
			const toGroup = groups.find((g) => g.id === overGroupId);
			if (!toGroup) return;
			moveTile(active.id as string, overGroupId, toGroup.tiles.length);
		}
	}

	function handleDragEnd({ active, over }: DragEndEvent) {
		setActiveId(null);
		if (!over || active.id === over.id) return;

		const activeGroup = findGroupForTile(active.id as string);
		const overGroup = findGroupForTile(over.id as string);

		if (!activeGroup) return;

		if (activeGroup.id === overGroup?.id) {
			// Same group reorder
			const oldIndex = activeGroup.tiles.findIndex((t) => t.id === active.id);
			const newIndex = activeGroup.tiles.findIndex((t) => t.id === over.id);
			if (oldIndex !== -1 && newIndex !== -1) {
				reorderTiles(activeGroup.id, arrayMove(activeGroup.tiles, oldIndex, newIndex));
			}
		}
	}

	function handleAddNewGroup() {
		addGroup(`Group ${groups.length + 1}`);
	}

	function handleMoveComplete(tileId: string, toGroupId: string) {
		const fromGroup = findGroupForTile(tileId);
		if (!fromGroup) return;
		const toGroup = groups.find((g) => g.id === toGroupId);
		if (!toGroup) return;
		moveTile(tileId, toGroupId, toGroup.tiles.length);
	}

	const movingTileGroup = movingTileId
		? findGroupForTile(movingTileId)
		: null;

	return (
		<>
			<DndContext
				sensors={sensors}
				collisionDetection={closestCenter}
				onDragStart={handleDragStart}
				onDragOver={handleDragOver}
				onDragEnd={handleDragEnd}
			>
				<div className="flex-1 overflow-y-auto px-6 py-4">
					{groups.map((group) => (
						<TileGroupComponent
							key={group.id}
							groupId={group.id}
							name={group.name}
							tiles={group.tiles}
							isReadOnly={false}
							onRename={renameGroup}
							onRemove={removeGroup}
							onAddTile={() => setAddDialogGroupId(group.id)}
							onRemoveTile={removeTile}
							onRenameTile={(id, name) =>
								updateTile(id, { name })
							}
							onResizeTile={updateTileSize}
							onMoveTile={setMovingTileId}
						/>
					))}

					<button
						onClick={handleAddNewGroup}
						className="
							mt-2 px-4 py-2 rounded-lg
							border border-dashed border-white/30
							text-white/50 hover:text-white hover:border-white/60
							text-sm transition-colors
						"
					>
						+ Add Group
					</button>
				</div>

				<DragOverlay>
					{findActiveTile() && (
						<div className="opacity-80 scale-105 shadow-2xl">
							<Tile
								tile={findActiveTile()!}
								isReadOnly={true}
							/>
						</div>
					)}
				</DragOverlay>
			</DndContext>

			{addDialogGroupId && (
				<AddAppDialog
					groupId={addDialogGroupId}
					onAdd={(tile) => addTile(addDialogGroupId, tile)}
					onClose={() => setAddDialogGroupId(null)}
				/>
			)}

			{movingTileId && movingTileGroup && (
				<MoveToGroupDialog
					tileId={movingTileId}
					currentGroupId={movingTileGroup.id}
					groups={groups}
					onMove={handleMoveComplete}
					onClose={() => setMovingTileId(null)}
				/>
			)}
		</>
	);
}
