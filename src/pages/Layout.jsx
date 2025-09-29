import * as React from "react";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import CssBaseline from "@mui/material/CssBaseline";
import AppBar from "@mui/material/AppBar";
import MenuIcon from "@mui/icons-material/Menu";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { IconButton, Paper, Slide } from "@mui/material";
import TopToolBar from "../components/TopToolBar";
import LogoutModal from "../components/LogoutModal";

const DRAWER_WIDTH = {
  MOBILE: "15%",
  DESKTOP: 80,
};

const DRAWER_WIDTH_HISTORY = {
  MOBILE: "75%",
  DESKTOP: 80,
};

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const [isClosing, setIsClosing] = React.useState(false);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [showMobileNav, setShowMobileNav] = React.useState(true);
  const lastScrollTop = React.useRef(0);
  const isChatPage = false;
  const [isLogoutModal, setIsLogoutModal] = React.useState(false);

  const [windowWidth, setWindowWidth] = React.useState(window.innerWidth);
  React.useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  React.useEffect(() => {
    const handleScroll = (e) => {
      const st = e.target.scrollTop;
      if (st > lastScrollTop.current && st > 100) setShowMobileNav(false);
      else if (st < lastScrollTop.current || st < 100) setShowMobileNav(true);
      lastScrollTop.current = st;
    };
    const mainContent = document.querySelector("main");
    if (mainContent) {
      mainContent.addEventListener("scroll", handleScroll);
      return () => mainContent.removeEventListener("scroll", handleScroll);
    }
  }, []);

  const handleSidebarClose = () => { setIsClosing(true); setSidebarOpen(false); };
  const handleDrawerTransitionEnd = () => setIsClosing(false);
  const handleSidebarToggle = () => { if (!isClosing) setSidebarOpen(!sidebarOpen); };
  const handleDrawerDesktopOpen = () => setDrawerOpen(true);
  const handleDrawerDesktopCloseClose = () => setDrawerOpen(false);

  const container = window !== undefined ? window.document.body : undefined;
  const isDesktop = windowWidth >= 900;
  const effectiveDrawerWidth = drawerOpen ? '12rem' : `${DRAWER_WIDTH.DESKTOP}px`;

  return (
    <Box sx={{ display: "flex", backgroundColor: "var(--bg-primary)", height: "100vh" }}>
      <CssBaseline />

      {!isDesktop && (
        <Slide direction="down" in={showMobileNav}>
          <Paper elevation={3} className="fixed top-0 left-0 right-0 z-50">
            <div className="flex items-center justify-between px-3 py-2">
              <div className="flex items-center gap-3">
                <IconButton onClick={handleSidebarToggle} className="active:scale-95 transition-transform">
                  <MenuIcon sx={{ fontSize: 20 }} />
                </IconButton>
              </div>
            </div>
          </Paper>
        </Slide>
      )}

      {!isChatPage && isDesktop && (
        <AppBar position="fixed" elevation={0} sx={{
          width: { xs: "100%", md: `calc(100% - ${effectiveDrawerWidth})` },
          ml: { xs: 0, md: `${effectiveDrawerWidth}` },
          zIndex: 1200,
          backgroundColor: "var(--bg-secondary)",
          borderBottom: "1px solid rgba(0,0,0,0.05)",
        }}>
          <TopToolBar handleLogout={() => setIsLogoutModal(true)} />
        </AppBar>
      )}

      <Box component="nav" sx={{ width: { md: effectiveDrawerWidth }, flexShrink: { md: 0 } }} aria-label="sidebar navigation">
        <Drawer
          container={container}
          variant="temporary"
          open={sidebarOpen}
          onTransitionEnd={handleDrawerTransitionEnd}
          onClose={handleSidebarClose}
          ModalProps={{ keepMounted: true }}
          sx={{ display: "block", "& .MuiDrawer-paper": { boxSizing: "border-box", width: DRAWER_WIDTH.MOBILE, backgroundColor: "var(--sidebar-bg)", color: "var(--sidebar-text)", overflowX: "hidden", transition: "all 225ms cubic-bezier(0.4, 0, 0.2, 1)", borderTopRightRadius: "16px", borderBottomRightRadius: "16px", zIndex: 1300 }, "& .MuiBackdrop-root": { backgroundColor: "rgba(0, 0, 0, 0.3)", backdropFilter: "blur(4px)", zIndex: 1250 } }}
        >
          <Sidebar handleLogout={() => setIsLogoutModal(true)} isMobile={true} onLinkClick={handleSidebarClose} />
        </Drawer>

        {/* Permanent Drawer - appears only on screens >900px */}
        <Drawer
          variant="permanent"
          sx={{ display: windowWidth > 900 ? "block" : "none", position: "relative", "& .MuiDrawer-paper": { boxSizing: "border-box", width: drawerOpen ? "12rem" : DRAWER_WIDTH.DESKTOP, backgroundColor: "var(--sidebar-bg)", transition: "width 0.3s ease-in-out", overflowX: "hidden" } }}
          open={drawerOpen}
        >
          <Sidebar
            handleLogout={() => setIsLogoutModal(true)}
            isMobile={false}
            onLinkClick={null}
            drawerOpen={drawerOpen}
            handleDrawerToggle={drawerOpen ? handleDrawerDesktopCloseClose : handleDrawerDesktopOpen}
          />
        </Drawer>
      </Box>

      <Box component="main" className="theme-bg-primary" sx={{
        flexGrow: 1,
        width: { xs: "100%", md: `calc(100% - ${effectiveDrawerWidth})` },
        height: "100%",
        overflow: "auto",
        pt: { xs: "56px", md: isChatPage ? 0 : "64px" },
        pl: isChatPage ? 0 : { xs: 1, md: 2 },
        pr: isChatPage ? 0 : { xs: 1, md: 2 },
        pb: isChatPage ? 0 : { xs: 1, md: 2 },
        transition: "width 0.3s ease-in-out, background-color 0.3s ease",
      }}>
        <Outlet />
      </Box>

      <LogoutModal open={isLogoutModal} onClose={() => setIsLogoutModal(false)} />
    </Box>
  );
}


