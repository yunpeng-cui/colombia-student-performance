/** Reveal the existing content without changing its data, prose, or chart geometry. */
export function reveal(node) {
	node.dataset.scrollReveal = 'waiting';
	const observer = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (entry.isIntersecting) node.dataset.scrollReveal = 'visible';
				else if (entry.boundingClientRect.top > window.innerHeight)
					node.dataset.scrollReveal = 'waiting';
			}
		},
		{ threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
	);
	observer.observe(node);
	return {
		destroy() {
			observer.disconnect();
		}
	};
}
