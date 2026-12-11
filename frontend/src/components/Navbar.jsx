import { Link, useNavigate, useSearchParams } from "react-router";
import socket from "../socket";

const Navbar = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const searchValue = searchParams.get("q") ?? "";

  const handleSearchChange = (event) => {
    const value = event.target.value;

    setSearchParams((currentParams) => {
      const nextParams = new URLSearchParams(currentParams);

      if (value) {
        nextParams.set("q", value);
      } else {
        nextParams.delete("q");
      }

      return nextParams;
    }, { replace: true });
  };

  const handleLogout = () => {
    socket.disconnect();
    localStorage.removeItem("tasknestToken");
    localStorage.removeItem("tasknestUser");
    navigate("/login", { replace: true });
  };

  return (
    <header className="grid h-[84px] grid-cols-[minmax(0,1fr)_minmax(220px,400px)_minmax(0,1fr)] items-center border-b border-[#86b89a] bg-[#f0fdf4] px-6 max-sm:flex max-sm:h-auto max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:py-4">
      <Link
        to="/"
        aria-label="TaskNest home"
        className="flex items-center gap-2 justify-self-start text-[22px] font-bold text-[#14532d] no-underline max-sm:text-xl"
      >
        <svg aria-hidden="true" viewBox="0 0 32 32" className="h-8 w-8" fill="none">
          <rect x="3" y="3" width="26" height="26" rx="7" fill="#14532d" />
          <path
            d="m9 16 4.2 4.2L23 10.5"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span>TaskNest</span>
      </Link>

      <label className="w-full">
        <span className="sr-only">Search members or action items</span>
        <input
          type="search"
          value={searchValue}
          onChange={handleSearchChange}
          placeholder="Search members or items"
          className="h-[50px] w-full rounded-md border-2 border-[#86b89a] bg-white px-4 text-base text-zinc-900 placeholder:text-[#6b8f71] focus:outline-none focus:ring-2 focus:ring-[#14532d]"
        />
      </label>

      <button
        type="button"
        onClick={handleLogout}
        className="justify-self-end rounded-lg bg-[#14532d] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0f3f22]"
      >
        Log out
      </button>
    </header>
  );
};

export default Navbar;
