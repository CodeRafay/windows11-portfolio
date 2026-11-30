'use client';

import { type KeyboardEvent, type RefObject, useState } from 'react';
import { LuClock, LuSearch, LuX } from 'react-icons/lu';
import styles from './FileExplorer.module.css';
import { clearHistory, readHistory, rememberSearch } from './search';

type Props = {
	folder: string;
	query: string;
	onChange: (query: string) => void;
	inputRef: RefObject<HTMLInputElement | null>;
};

/** Explorer's search box, with Windows' recent searches dropdown. */
function SearchBox({ folder, query, onChange, inputRef }: Props) {
	// Recent searches while the dropdown is open, null while it's closed.
	const [recent, setRecent] = useState<string[] | null>(null);
	const [active, setActive] = useState(-1);

	const openRecent = () => {
		const entries = readHistory();
		setRecent(entries.length ? entries : null);
		setActive(-1);
	};

	const pick = (search: string) => {
		onChange(search);
		rememberSearch(search);
		setRecent(null);
	};

	const onKeyDown = (e: KeyboardEvent) => {
		if (recent) {
			if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
				e.preventDefault();
				const step = e.key === 'ArrowDown' ? 1 : -1;
				setActive((a) =>
					Math.min(Math.max(a + step, 0), recent.length - 1),
				);
				return;
			}
			if (e.key === 'Enter' && recent[active]) {
				e.preventDefault();
				pick(recent[active]);
				return;
			}
			if (e.key === 'Escape') {
				setRecent(null);
				return;
			}
		}
		if (e.key === 'Escape') onChange('');
		else if (e.key === 'Enter') rememberSearch(query);
	};

	return (
		<div className={styles.searchBox}>
			<label className={styles.search}>
				<input
					ref={inputRef}
					placeholder={`Search ${folder}`}
					aria-label={`Search ${folder}`}
					value={query}
					onChange={(e) => {
						setRecent(null);
						onChange(e.target.value);
					}}
					onFocus={() => !query && openRecent()}
					onBlur={() => {
						rememberSearch(query);
						setRecent(null);
					}}
					onKeyDown={onKeyDown}
					aria-expanded={!!recent}
					aria-controls="explorer-recent-searches"
					role="combobox"
				/>
				{query ? (
					<button
						type="button"
						className={styles.clearSearch}
						aria-label="Clear search"
						// Keep focus in the box, like Windows.
						onMouseDown={(e) => e.preventDefault()}
						onClick={() => onChange('')}
					>
						<LuX />
					</button>
				) : (
					<LuSearch />
				)}
			</label>
			{recent && (
				<ul
					id="explorer-recent-searches"
					className={styles.recent}
					role="listbox"
					aria-label="Recent searches"
					// Clicks here must not blur the input and close the list first.
					onMouseDown={(e) => e.preventDefault()}
				>
					<li className={styles.recentTitle} role="presentation">
						Recent searches
					</li>
					{recent.map((search, i) => (
						<li
							key={search}
							role="option"
							aria-selected={i === active}
							className={i === active ? styles.recentActive : ''}
							onClick={() => pick(search)}
							onMouseEnter={() => setActive(i)}
						>
							<LuClock />
							{search}
						</li>
					))}
					<li role="presentation">
						<button
							type="button"
							className={styles.clearHistory}
							onClick={() => {
								clearHistory();
								setRecent(null);
							}}
						>
							Clear search history
						</button>
					</li>
				</ul>
			)}
		</div>
	);
}

export default SearchBox;
