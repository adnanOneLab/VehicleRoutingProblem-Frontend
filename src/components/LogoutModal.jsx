import { Dialog, DialogContent } from "@mui/material";
import { useThemeContext } from "../context/ThemeContext";
import { useAuth0 } from "@auth0/auth0-react";

const Button = ({ children, variant = 'contained', onClick }) => (
  <button
    onClick={onClick}
    className={
      variant === 'outlined'
        ? 'px-4 py-2 rounded border border-gray-400'
        : 'px-4 py-2 rounded bg-blue-600 text-white'
    }
  >
    {children}
  </button>
)

const LogoutModal = ({ open, onClose }) => {
  const handleCloseModal = () => {
    onClose(false);
  };

  const { logout } = useAuth0();
  const { darkMode } = useThemeContext();

  return (
    <Dialog
      open={open}
      onClose={handleCloseModal}
      maxWidth="xs"
      fullWidth
      className="rounded-xl"
      sx={{
        "& .MuiPaper-root": {
          maxWidth: "300px",
          backgroundColor: darkMode ? "#1e1e1e" : "#ffffff",
          color: darkMode ? "#ffffff" : "#000000",
        },
      }}
    >
      <form className="py-5 px-3">
        <DialogContent>
          <h3 className={`font-francois text-xl mb-3 text-center ${darkMode ? "text-white" : "text-black"}`}>
            Are you sure?
          </h3>
          <p className={`font-biryani text-center ${darkMode ? "text-gray-300" : "text-[#08080896]"}`}>
            Are you sure you want to Logout?
          </p>
        </DialogContent>
        <div className="flex justify-between p-2 !px-5">
          <Button onClick={(e) => {
            e.preventDefault();
            onClose(false)
          }} variant="outlined">No</Button>
          <Button onClick={(e) => {
            e.preventDefault();
            logout({ logoutParams: { returnTo: window.location.origin } })
          }} variant="contained">Yes</Button>
        </div>
      </form>
    </Dialog>
  );
};

export default LogoutModal;


