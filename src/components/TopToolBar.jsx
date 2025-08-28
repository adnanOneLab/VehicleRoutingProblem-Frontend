import { Toolbar, Box } from "@mui/material";
import ProfileAvatar from "./ProfileAvatar";
import WbSunnyOutlinedIcon from "@mui/icons-material/WbSunnyOutlined";
import Brightness2OutlinedIcon from "@mui/icons-material/Brightness2Outlined";
import { useThemeContext } from '../context/ThemeContext';
import { useSelector } from 'react-redux';
import { selectPageTitle, selectSubTitle } from '../features/ui/uiSlice';

export default function TopToolBar({ handleLogout }) {
  const { darkMode, toggleTheme } = useThemeContext();
  const pageTitle = useSelector(selectPageTitle);
  const subTitle = useSelector(selectSubTitle);
  return (
    <Toolbar
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        height: { xs: "56px", sm: "64px" },
        minHeight: { xs: "56px", sm: "64px" },
        padding: { xs: "0 8px", sm: "0 16px" },
        width: "100%",
        backgroundColor: darkMode ? 'black' : 'white',
        boxShadow: "none",
      }}
      variant="dense"
    >
      <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center' }}>
        <h5
          className={`
            font-medium whitespace-nowrap overflow-hidden text-2xl text-ellipsis
            ${subTitle
              ? `uppercase font-francois ${darkMode ? 'text-[#7AB8FF]' : 'text-[#356F9F]'}`
              : `${darkMode ? 'text-white' : 'text-[#1B2531]'}`
            }
            sm:normal-case sm:font-inherit ${darkMode ? 'sm:text-gray-300' : 'sm:text-gray-600'}
          `}
        >
          {subTitle || pageTitle}
        </h5>
      </Box>

      <div
        onClick={toggleTheme}
        className="w-8 h-8 flex items-center justify-center rounded-full cursor-pointer border border-gray-500 transition-colors duration-300"
        style={{
          backgroundColor: darkMode ? '#010409' : '#F3F4F6',
          color: darkMode ? 'white' : 'black'
        }}
      >
        {darkMode ? <Brightness2OutlinedIcon fontSize="small" /> : <WbSunnyOutlinedIcon fontSize="small" />}
      </div>

      <ProfileAvatar handleLogout={handleLogout} />
    </Toolbar>
  );
}


