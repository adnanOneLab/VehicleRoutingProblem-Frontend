import { Link, useLocation } from "react-router-dom";
import { TbSmartHome } from "react-icons/tb";
import logo from "../assets/logo-white.png";
import { CgFileDocument } from "react-icons/cg";
import { BsChatDots } from "react-icons/bs";
import { IconButton, Tooltip } from "@mui/material";
import LogoutIcon from "@mui/icons-material/Logout";
import { ChevronLeft, ChevronRight } from "@mui/icons-material";
import Brightness2OutlinedIcon from "@mui/icons-material/Brightness2Outlined";
import WbSunnyOutlinedIcon from "@mui/icons-material/WbSunnyOutlined";
import { useThemeContext } from "../context/ThemeContext";

export default function Sidebar({
  handleLogout,
  isMobile,
  onLinkClick,
  drawerOpen,
  handleDrawerToggle,
}) {
  const location = useLocation();
  const currentPath = location.pathname;
  const { darkMode, toggleTheme } = useThemeContext();

  const handleClick = () => {
    if (isMobile && onLinkClick) {
      onLinkClick();
    }
  };

  const links = [
    {
      link: "/",
      keywords: ["/", "/chat", "/chat/", "/chat/:id"],
      label: "Home",
      icon: <TbSmartHome />,
    },
  ];

  return (
    <div className="flex flex-col h-full py-4">
      <div className="flex items-center w-full px-4">
        <img src={logo} alt="Logo" className="w-8" />
        {drawerOpen && (
          <span className="text-white text-md font-francois font-medium ml-2 whitespace-nowrap">
            Wise Agent
          </span>
        )}

        {!isMobile && handleDrawerToggle && (
          <IconButton
            onClick={handleDrawerToggle}
            sx={{
              backgroundColor: "white",
              borderRadius: "50%",
              padding: "0.1px",
              color: "#1B2531",
              marginLeft: "auto",
              "&:hover": { backgroundColor: "#f0f0f0" },
            }}
          >
            {drawerOpen ? (
              <ChevronLeft sx={{ fontSize: 16 }} />
            ) : (
              <ChevronRight sx={{ fontSize: 16 }} />
            )}
          </IconButton>
        )}
      </div>

      <div className="flex flex-col flex-grow justify-between">
        <div className="flex flex-col space-y-4 py-4 w-full">
          {links.map((i, index) => (
            <Tooltip title={!drawerOpen ? i.label : ""} placement="right" arrow key={index}>
              <Link to={i.link} onClick={handleClick} className="w-full">
                <div
                  className={`flex items-center transition-colors ${
                    drawerOpen ? "justify-start px-4" : "justify-center"
                  } text-xs text-center p-2 transition-all duration-300 ${
                    i.keywords.some(
                      (keyword) =>
                        keyword === currentPath ||
                        (keyword.includes(":id") && currentPath.startsWith(keyword.split(":id")[0]))
                    )
                      ? "text-white border-l-4 border-white"
                      : "text-gray-400 hover:text-gray-200"
                  }`}
                >
                  <div className="flex justify-center text-2xl">{i.icon}</div>
                  {drawerOpen && <span className="ml-2 text-sm font-biryani">{i.label}</span>}
                </div>
              </Link>
            </Tooltip>
          ))}
        </div>

        <div className="flex items-center flex-col justify-between space-y-2 px-4 w-full">
          <div
            onClick={toggleTheme}
            className="w-8 h-8 flex items-center justify-center rounded-full cursor-pointer border border-gray-500 transition-colors duration-300"
            style={{
              backgroundColor: darkMode ? "#010409" : "#F3F4F6",
              color: darkMode ? "white" : "black",
            }}
          >
            {darkMode ? (
              <Brightness2OutlinedIcon fontSize="small" />
            ) : (
              <WbSunnyOutlinedIcon fontSize="small" />
            )}
          </div>

          <IconButton className="!text-white" onClick={handleLogout}>
            <LogoutIcon />
          </IconButton>
        </div>
      </div>
    </div>
  );
}


