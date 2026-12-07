import login_ribbon from "../assets/login_ribbon.png";
import logo from "../assets/logo.png";

const AuthPage = () => {
  return (
    <div className="w-full bg-white h-screen rounded-[30px] sm:rounded-[38px] grid grid-cols-1 lg:grid-cols-12 min-h-160 lg:min-h-180">
      {/* -------- Hero -------- */}
      <div className="relative lg:col-span-6 p-2 sm:p-3 flex flex-col">
        <div className="relative size-full rounded-[26px] sm:rounded-4xl overflow-hidden flex flex-col justify-between p-8 sm:p-12 text-white bg-black">
          <img
            src={login_ribbon}
            alt="Picora"
            className="absolute inset-0 size-full object-cover object-center"
          />

          <div className="absolute inset-0 bg-linear-to-b from-black/30 via-black/60 to-black" />

          <div className="relative z-10 mt-auto pt-24 sm:pt-32">
            <h2 className="text-4xl sm:text-5xl lg:text-5xl font-medium">
              MY Photos
            </h2>

            <p className="text-xs sm:text-sm text-white/80 leading-relaxed max-w-sm mt-4 sm:mt-5">
              Safely store and organize your HD photos and videos.
            </p>
          </div>
        </div>
      </div>


    </div>
  )
}

export default AuthPage