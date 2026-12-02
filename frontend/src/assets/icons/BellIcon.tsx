type Props = {
    color: string;
    size: string;
}

export const BellIcon = ({ color, size }: Props) => {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" fill={color} height={size} width={size} viewBox="7.29 3.27 33.45 41.69">
            <path d="M9.27,38.71q-0.85,0-1.41-0.57T7.29,36.73t0.57-1.41t1.41-0.57h1.77V20.25q0-4.45 2.57-8.03T20.52,7.7V6.77q0-1.48 1.02-2.49T24,3.27t2.46,1.02t1.02,2.49V7.7q4.33,0.91 6.92,4.5t2.59,8.05V34.75h1.74q0.85,0 1.43,0.57t0.58,1.41t-0.58,1.41t-1.43,0.57H9.27Zm14.75,6.25q-1.76,0-3.01-1.25t-1.25-3.01h8.48q0,1.76-1.25,3.01t-2.98,1.25Z"></path>
        </svg>
    )
}