import { useAuth0 } from "@auth0/auth0-react";
import { Box, Typography, Paper } from "@mui/material";
import LogoutIcon from "@mui/icons-material/Logout";
import CommonButton from "./CommonButton";

const UserAccessDenied = ({ email, name }) => {
  const { logout } = useAuth0();

  const handleLogout = () => {
    logout({ logoutParams: { returnTo: window.location.origin } });
  };

  return (
    <Box 
      sx={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        backgroundColor: "#f5f5f5"
      }}
    >
      <Paper
        elevation={3}
        sx={{
          padding: 4,
          maxWidth: 450,
          textAlign: "center",
          borderRadius: 2,
        }}
      >
        <Typography variant="h5" component="h2" gutterBottom className="font-francois">
          Access Denied
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph className="font-biryani">
          User <strong>{email || name}</strong> does not have access to this application.
        </Typography>
        <CommonButton
          variant="filled"
          size="md"
          icon={<LogoutIcon />}
          onClick={handleLogout}
          style={{ marginTop: 16 }}
        >
          Logout
        </CommonButton>
      </Paper>
    </Box>
  );
};

export default UserAccessDenied;


