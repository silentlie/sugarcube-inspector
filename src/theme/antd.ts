import { theme, type ThemeConfig } from "antd";

/** Ant Design component appearance, independent of syntax highlighting. */
export const antdTheme: ThemeConfig = {
  algorithm: [theme.darkAlgorithm, theme.compactAlgorithm],
  // Keep the virtual tree's height estimate aligned with its 28px row controls.
  components: { Tree: { titleHeight: 28 } },
};
