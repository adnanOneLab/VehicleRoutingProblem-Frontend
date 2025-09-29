import { Avatar, IconButton, Menu, MenuItem, Typography, Divider, Box } from "@mui/material";
import { useState } from "react";
import LogoutIcon from "@mui/icons-material/Logout";
import EmailIcon from "@mui/icons-material/Email";
import { useThemeContext } from "../context/ThemeContext";
import { useAuth0 } from "@auth0/auth0-react";

const getInitials = (user) => {
  if (user?.given_name && user?.family_name) {
    return (
      user.given_name[0]?.toUpperCase() +
      user.family_name[0]?.toUpperCase()
    );
  }
  if (user?.name) {
    const parts = user.name.split(" ");
    if (parts.length >= 2) {
      return (
        parts[0][0]?.toUpperCase() +
        parts[1][0]?.toUpperCase()
      );
    }
    return parts[0][0]?.toUpperCase();
  }
  if (user?.email) {
    return user.email[0]?.toUpperCase();
  }
  return "U";
};

const ProfileAvatar = ({ handleLogout, size = "medium" }) => {
  const { user } = useAuth0();
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);
  const { darkMode } = useThemeContext();

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogoutClick = () => {
    handleClose();
    handleLogout();
  };

  const getUserDisplayName = () => {
    if (user?.given_name && user?.family_name) {
      return `${user.given_name} ${user.family_name}`;
    }
    if (user?.name) {
      return user.name;
    }
    return user?.email || "User";
  };

  return (
    <>
      <IconButton
        onClick={handleClick}
        size={size}
        sx={{
          padding: size === "small" ? "4px" : "8px",
        }}
      >
        <Avatar
          sx={{
            width: size === "small" ? 32 : 40,
            height: size === "small" ? 32 : 40,
            backgroundColor: "#1B2531",
            fontSize: size === "small" ? "0.875rem" : "1rem"
          }}
        >
          {getInitials(user)}
        </Avatar>
      </IconButton>
      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        onClick={handleClose}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
        PaperProps={{
          sx: {
            backgroundColor: darkMode ? '#1e1e1e' : '#ffffff',
            color: darkMode ? '#ffffff' : 'inherit',
            border: darkMode ? '1px solid #333' : 'none',
            minWidth: '280px',
            '& .MuiMenuItem-root': {
              color: darkMode ? '#ffffff' : 'inherit',
              padding: '12px 16px',
            },
            '& .MuiDivider-root': {
              borderColor: darkMode ? '#333' : 'rgba(0, 0, 0, 0.12)',
              margin: '4px 0',
            }
          }
        }}
      >
        <Box sx={{ p: 2, pb: 1 }}>
          <Typography
            variant="h6"
            sx={{
              fontSize: { xs: "16px", sm: "18px" },
              fontWeight: 600,
              color: darkMode ? '#ffffff' : 'inherit',
              mb: 0.5
            }}
          >
            {getUserDisplayName()}
          </Typography>
          {user?.email && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
              <EmailIcon sx={{ fontSize: '16px', color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)' }} />
              <Typography
                variant="body2"
                className="font-biryani"
                sx={{
                  fontSize: { xs: "13px", sm: "14px" },
                  color: darkMode ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)',
                  wordBreak: 'break-all'
                }}
              >
                {user.email}
              </Typography>
            </Box>
          )}
        </Box>
        <Divider />
        <MenuItem
          onClick={handleLogoutClick}
          sx={{
            gap: 1.5,
            py: { xs: 1, sm: 1.25 },
            '&:hover': {
              backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)',
            }
          }}
        >
          <LogoutIcon sx={{ fontSize: { xs: "20px", sm: "22px" } }} />
          <Typography
            variant="body2"
            className="font-biryani"
            sx={{
              fontSize: { xs: "14px", sm: "15px" },
              fontWeight: 500
            }}
          >
            Sign Out
          </Typography>
        </MenuItem>
      </Menu>
    </>
  );
};

export default ProfileAvatar;


