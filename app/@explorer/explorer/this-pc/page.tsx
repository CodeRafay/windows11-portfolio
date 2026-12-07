import Image from 'next/image';
import Link from 'next/link';
import { BsFillPinAngleFill } from 'react-icons/bs';
import { RiArrowDropDownLine } from 'react-icons/ri';
import FileExplorer from '../../../../components/windows/FileExplorer/FileExplorer';
import styles from '../../../../styles/utils/GridList.module.css';
import { pageMetadata } from '../../../../lib/metadata';

export const metadata = pageMetadata({
	title: 'This PC',
	description:
		"Yeah, this is the file explorer's this PC page. Nothing interesting here.",
	path: '/explorer/this-pc',
});

function ThisPC() {
	const content = () => {
		return (
			<>
				<div className={styles.dropdownNav}>
					<RiArrowDropDownLine />
					<h2>Folders (6)</h2>
					<div />
				</div>
				<div className={styles.wrapper}>
					<Link
						href="/explorer/desktop"
						className={styles.item}
						draggable={false}
					>
						<div>
							<Image
								src="/icons/desktop/desktop.png"
								alt=""
								width={50}
								height={50}
							/>
						</div>
						<div>
							<p>Desktop</p>
							<p>This PC</p>
							<BsFillPinAngleFill />
						</div>
					</Link>
					<Link
						href="/explorer/downloads"
						className={styles.item}
						draggable={false}
					>
						<div>
							<Image
								src="/icons/downloads/downloads.png"
								alt=""
								width={50}
								height={50}
							/>
						</div>
						<div>
							<p>Downloads</p>
							<p>This PC</p>
							<BsFillPinAngleFill />
						</div>
					</Link>

					<Link
						href="/explorer/documents"
						className={styles.item}
						draggable={false}
					>
						<div>
							<Image
								src="/icons/documents/documents.png"
								alt=""
								width={50}
								height={50}
							/>
						</div>
						<div>
							<p>Documents</p>
							<p>This PC</p>
							<BsFillPinAngleFill />
						</div>
					</Link>

					<Link
						href="/explorer/pictures"
						className={styles.item}
						draggable={false}
					>
						<div>
							<Image
								src="/icons/pictures/pictures.png"
								alt=""
								width={50}
								height={50}
							/>
						</div>
						<div>
							<p>Pictures</p>
							<p>This PC</p>
							<BsFillPinAngleFill />
						</div>
					</Link>

					<Link
						href="/explorer/videos"
						className={styles.item}
						draggable={false}
					>
						<div>
							<Image
								src="/icons/videos/videos.png"
								alt=""
								width={50}
								height={50}
							/>
						</div>
						<div>
							<p>Videos</p>
							<p>This PC</p>
							<BsFillPinAngleFill />
						</div>
					</Link>

					<Link
						href="/explorer/music"
						className={styles.item}
						draggable={false}
					>
						<div>
							<Image
								src="/icons/music/music.png"
								alt=""
								width={50}
								height={50}
							/>
						</div>
						<div>
							<p>Music</p>
							<p>This PC</p>
							<BsFillPinAngleFill />
						</div>
					</Link>
				</div>
				<div className={styles.dropdownNav}>
					<RiArrowDropDownLine />
					<h2>Devices and drives (2)</h2>
					<div />
				</div>

				<div className={styles.wrapper}>
					<Link
						href="/explorer/drives/C"
						className={`${styles.item} ${styles.disk}`}
						draggable={false}
					>
						<div>
							<Image
								src="/icons/drives/c.png"
								alt=""
								width={50}
								height={50}
							/>
						</div>
						<div>
							<p>250GB SSD (C:)</p>
							<span className={styles.progressBar} />
							<p>85.8 GB free of 222 GB</p>
						</div>
					</Link>
					<Link
						href="/explorer/drives/D"
						className={`${styles.item} ${styles.disk}`}
						draggable={false}
					>
						<div>
							<Image
								src="/icons/drives/d.png"
								alt=""
								width={50}
								height={50}
							/>
						</div>
						<div>
							<p>1TB SSD (D:)</p>
							<span className={styles.progressBar} />
							<p>393 GB free of 465 GB</p>
						</div>
					</Link>
				</div>
			</>
		);
	};

	return (
		<FileExplorer
			folder="This PC"
			topNav={false}
			itemCount={8}
			icon="this-pc"
			component={content()}
		/>
	);
}

export default ThisPC;
