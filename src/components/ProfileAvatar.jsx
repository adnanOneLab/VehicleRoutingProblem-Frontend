import { Avatar, IconButton } from "@mui/material";

const ProfileAvatar = ({ handleLogout, size = "medium" }) => {
  return (
    <IconButton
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
        U
      </Avatar>
    </IconButton>
  );
};

export default ProfileAvatar;


