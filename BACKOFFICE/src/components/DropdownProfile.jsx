import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Transition from '../utils/Transition';
import { useAuth } from '../utils/AuthContext';

import UserAvatar from '../images/user-avatar-32.png';

function DropdownProfile({ align }) {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const trigger = useRef(null);
  const dropdown = useRef(null);

  // close on click outside
  useEffect(() => {
    const clickHandler = ({ target }) => {
      if (!dropdown.current) return;
      if (!dropdownOpen || dropdown.current.contains(target) || trigger.current.contains(target)) return;
      setDropdownOpen(false);
    };
    document.addEventListener('click', clickHandler);
    return () => document.removeEventListener('click', clickHandler);
  }, [dropdownOpen]);

  // close if the esc key is pressed
  useEffect(() => {
    const keyHandler = ({ keyCode }) => {
      if (!dropdownOpen || keyCode !== 27) return;
      setDropdownOpen(false);
    };
    document.addEventListener('keydown', keyHandler);
    return () => document.removeEventListener('keydown', keyHandler);
  }, [dropdownOpen]);

  // si cambia la foto del usuario, resetea error
  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.photo, user?.photo_dir, user?.modified]);

  /**
   * ✅ Importante:
   * Tu backoffice está en :50574 (solo front), pero uploads están en el API :9344 (o dominio https).
   * Por eso el avatar debe salir del mismo host que VITE_API_URL, quitando /api.
   */
  const UPLOADS_BASE = useMemo(() => {
    const raw = (import.meta.env.VITE_API_URL || '').trim();
    if (!raw) return '';
    const noTrailingSlash = raw.endsWith('/') ? raw.slice(0, -1) : raw;
    return noTrailingSlash.replace(/\/api$/i, '');
  }, []);

  const cacheBuster = user?.modified || user?.modified_at || Date.now();

  const remoteAvatarSrc =
    user?.photo && user?.photo_dir && UPLOADS_BASE
      ? `${UPLOADS_BASE}/uploads/users/${user.photo_dir}/${user.photo}?v=${encodeURIComponent(cacheBuster)}`
      : '';

  const avatarSrc = !avatarFailed && remoteAvatarSrc ? remoteAvatarSrc : UserAvatar;

  return (
    <div className="relative inline-flex">
      <button
        ref={trigger}
        className="inline-flex justify-center items-center group"
        aria-haspopup="true"
        onClick={() => setDropdownOpen(!dropdownOpen)}
        aria-expanded={dropdownOpen}
      >
        <img
          className="w-8 h-8 rounded-full"
          src={avatarSrc}
          width="32"
          height="32"
          alt="User"
          onError={() => setAvatarFailed(true)}
        />
        <div className="flex items-center truncate">
          <span className="truncate ml-2 text-sm font-medium text-gray-600 dark:text-gray-100 group-hover:text-gray-800 dark:group-hover:text-white">
            {user?.nombre ? `${user.nombre}${user?.apellido ? ` ${user.apellido}` : ''}` : (user?.email || 'Cuenta')}
          </span>
          <svg className="w-3 h-3 shrink-0 ml-1 fill-current text-gray-400 dark:text-gray-500" viewBox="0 0 12 12">
            <path d="M5.9 11.4L.5 6l1.4-1.4 4 4 4-4L11.3 6z" />
          </svg>
        </div>
      </button>

      <Transition
        className={`origin-top-right z-10 absolute top-full min-w-44 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700/60 py-1.5 rounded-lg shadow-lg overflow-hidden mt-1 ${align === 'right' ? 'right-0' : 'left-0'}`}
        show={dropdownOpen}
        enter="transition ease-out duration-200 transform"
        enterStart="opacity-0 -translate-y-2"
        enterEnd="opacity-100 translate-y-0"
        leave="transition ease-out duration-200"
        leaveStart="opacity-100"
        leaveEnd="opacity-0"
      >
        <div ref={dropdown} onFocus={() => setDropdownOpen(true)} onBlur={() => setDropdownOpen(false)}>
          <div className="pt-0.5 pb-2 px-3 mb-1 border-b border-gray-200 dark:border-gray-700/60">
            <div className="font-medium text-gray-800 dark:text-gray-100">
              {user?.email || 'Usuario'}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 italic">
              {user?.cargo|| (user?.cargo ? `ROL ${user.cargo}` : 'sesión')}
            </div>
          </div>
          <ul>
            <li>
              <button
                className="w-full text-left font-medium text-sm text-violet-500 hover:text-violet-600 dark:hover:text-violet-400 flex items-center py-1 px-3"
                onClick={async () => {
                  setDropdownOpen(false);
                  await signOut();
                  navigate('/login', { replace: true });
                }}
              >
                Cerrar sesión
              </button>
            </li>
          </ul>
        </div>
      </Transition>
    </div>
  );
}

export default DropdownProfile;