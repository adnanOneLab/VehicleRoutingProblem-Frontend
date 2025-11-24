import { Box, Typography, Paper } from "@mui/material";

const UserAccessDenied = ({ email, name }) => {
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
          This feature is not available.
        </Typography>
      </Paper>
    </Box>
  );
};

export default UserAccessDenied;


