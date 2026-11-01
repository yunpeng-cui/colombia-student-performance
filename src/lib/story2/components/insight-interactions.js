// Keep pointer and keyboard tooltips inside the viewport.
export function tooltipPosition(event) {
	const rect = event.currentTarget.getBoundingClientRect();
	const x = event.clientX ?? rect.left + rect.width / 2;
	const y = event.clientY ?? rect.top + rect.height / 2;
	return {
		x: Math.max(12, Math.min(window.innerWidth - 292, x + 16)),
		y: Math.max(12, Math.min(window.innerHeight - 220, y + 18))
	};
}
