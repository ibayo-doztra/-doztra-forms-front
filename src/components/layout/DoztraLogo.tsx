import doztraLogo from "@/assets/doztra-logo.png";

type Props = {
  className?: string;
  width?: number;
  height?: number;
  fetchPriority?: "high" | "low" | "auto";
  loading?: "eager" | "lazy";
};

export function DoztraLogo({
  className = "size-10",
  width = 40,
  height = 40,
  fetchPriority,
  loading,
}: Props) {
  return (
    <img
      src={doztraLogo}
      alt="Doztra Forms logo"
      width={width}
      height={height}
      fetchPriority={fetchPriority}
      loading={loading}
      decoding="async"
      className={`${className} object-contain`}
    />
  );
}
