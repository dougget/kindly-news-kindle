import { useTheme } from "next-themes"
import { Toaster as Sonner } from "sonner"
type ToasterProps = React.ComponentProps<typeof Sonner>
const Toaster = ({ ...props }: ToasterProps) => {
  let themeContext: { theme?: string; systemTheme?: string } = {};
  try {
    themeContext = useTheme();
  } catch (e) {
    // Fallback if context is missing
    themeContext = { theme: 'light' };
  }
  const { theme = "system" } = themeContext;
  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-white group-[.toaster]:text-black group-[.toaster]:border-2 group-[.toaster]:border-black group-[.toaster]:shadow-none font-bold uppercase tracking-tight",
          description: "group-[.toast]:text-black/70 font-medium normal-case",
          actionButton:
            "group-[.toast]:bg-black group-[.toast]:text-white",
          cancelButton:
            "group-[.toast]:bg-white group-[.toast]:text-black group-[.toast]:border-2 group-[.toast]:border-black",
        },
      }}
      {...props}
    />
  )
}
export { Toaster }