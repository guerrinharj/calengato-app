import type { CSSProperties } from "react";
import Image from "next/image";
import { art } from "@/lib/campaign";

const photos = [
    { page: 9, x: 17, y: 2 },
    { page: 19, x: 8, y: 32 },
    { page: 11, x: 92, y: 28 },
    { page: 5, x: 25, y: 57 },
    { page: 13, x: 77, y: 57 },
    { page: 15, x: 24, y: 89 },
    { page: 23, x: 81, y: 86 },
];

export default function CalendarPhotos() {
    return (
        <div className="calendar-photos" aria-hidden="true">
            {photos.map(({ page, x, y }) => (
                <Image
                    key={page}
                    className="calendar-photo"
                    data-meow={page}
                    src={art(page)}
                    alt=""
                    width={969}
                    height={685}
                    sizes="(max-width: 700px) 37vw, 30vw"
                    style={{
                        "--photo-x": `${x}%`,
                        "--photo-y": `${y}%`,
                    } as CSSProperties}
                />
            ))}
        </div>
    );
}
