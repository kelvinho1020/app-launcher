import { TileGroup } from "../types";

interface MoveToGroupDialogProps {
	tileId: string;
	currentGroupId: string;
	groups: TileGroup[];
	onMove: (tileId: string, toGroupId: string) => void;
	onClose: () => void;
}

export function MoveToGroupDialog({
	tileId,
	currentGroupId,
	groups,
	onMove,
	onClose,
}: MoveToGroupDialogProps) {
	return (
		<div
			className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
			onClick={onClose}
		>
			<div
				className="bg-gray-800 rounded-xl shadow-2xl w-72 border border-gray-600"
				onClick={(e) => e.stopPropagation()}
			>
				<div className="px-6 py-4 border-b border-gray-700">
					<h2 className="text-white font-semibold">Move to Group</h2>
				</div>
				<div className="p-2">
					{groups
						.filter((g) => g.id !== currentGroupId)
						.map((group) => (
							<button
								key={group.id}
								className="
									w-full text-left px-4 py-3 text-white rounded-lg
									hover:bg-gray-700 transition-colors text-sm
								"
								onClick={() => {
									onMove(tileId, group.id);
									onClose();
								}}
							>
								{group.name}
							</button>
						))}
					{groups.filter((g) => g.id !== currentGroupId).length === 0 && (
						<p className="text-gray-400 text-sm px-4 py-3">
							No other groups available
						</p>
					)}
				</div>
				<div className="px-4 pb-4">
					<button
						onClick={onClose}
						className="
							w-full py-2 rounded bg-gray-700 text-gray-300
							hover:bg-gray-600 text-sm transition-colors
						"
					>
						Cancel
					</button>
				</div>
			</div>
		</div>
	);
}
