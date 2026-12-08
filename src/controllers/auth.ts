import { Request, Response, CookieOptions } from 'express';
import { AuthService, REFRESH_TOKEN_MS } from '../services/auth';
import { UnauthorizedError } from '../apperrors/apperror';

const authService = new AuthService();

export class AuthController {
  /**
   * @openapi
   * /auth/register:
   *   post:
   *     summary: Register a new admin
   *     tags:
   *       - Auth
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/RegisterInput'
   *     responses:
   *       201:
   *         description: Admin created
   *       400:
   *         description: Validation failed
   *       409:
   *         description: Admin already exists
   *       500:
   *         description: Internal server error
   */
  register = async (req: Request, res: Response): Promise<void> => {
    const { name, email, password } = req.body;
    const admin = await authService.register(name, email, password);
    res.status(201).json(admin);
  };

   /**
   * @openapi
   * /auth/login:
   *   post:
   *     summary: Log in as an admin and receive a JWT
   *     tags:
   *       - Auth
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: '#/components/schemas/LoginInput'
   *     responses:
   *       200:
   *         description: Logged in, returns token and admin details
   *       400:
   *         description: Validation failed
   *       401:
   *         description: Invalid credentials
   *       500:
   *         description: Internal server error
   */
   login = async (req: Request, res: Response): Promise<void> => {
    const { email, password } = req.body;
    const { accessToken, refreshToken } = await authService.login(email, password);
    res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions);
    res.status(200).json({ token: accessToken });
  };

    /**
   * @openapi
   * /auth/refresh:
   *   post:
   *     summary: Get a new access token using the refreshToken cookie
   *     description: The refresh token is rotated, so a new cookie is set each time.
   *     tags:
   *       - Auth
   *     responses:
   *       200:
   *         description: Returns a new access token
   *       401:
   *         description: Missing, invalid or expired refresh token
   */
  refresh = async (req: Request, res: Response): Promise<void> => {
    const oldToken = req.cookies?.[REFRESH_COOKIE]; //get the refresh token from the cookie
    if (!oldToken) throw new UnauthorizedError('No refresh token'); //if there is no refresh token, throw an error
    try {
        const { accessToken, refreshToken } = await authService.refresh(oldToken); //call the refresh method in the authService to get a new tokens
        res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions); //set the new refresh token in the cookie
        res.status(200).json({ token: accessToken });
    } catch (error) {
        // Remove the invalid cookie before passing the error on
        res.clearCookie(REFRESH_COOKIE, clearCookieOptions);
        throw error;
    }
  };

    /**
   * @openapi
   * /auth/logout:
   *   post:
   *     summary: Log out and revoke the refresh token
   *     tags:
   *       - Auth
   *     responses:
   *       204:
   *         description: Logged out (also succeeds if already logged out)
   */
  logout = async (req: Request, res: Response): Promise<void> => {
    const token = req.cookies?.[REFRESH_COOKIE]; //get the refresh token from the cookie
    if (token) await authService.logout(token); //call the logout method in the authService to revoke the refresh token
    res.clearCookie(REFRESH_COOKIE, clearCookieOptions); //clear the cookie on logout
    res.sendStatus(204);
  };
}

const REFRESH_COOKIE = 'refreshToken';

const refreshCookieOptions: CookieOptions = {
    httpOnly: true, //prevents javascript fom reading the cookie
    secure: false, // HTTPS only in production
    sameSite: 'strict', //prevents cookie from being sent along with cross site requests
    path: '/api/v1/auth', //only send cookie to this path
    maxAge: REFRESH_TOKEN_MS,
};

// clearCookie needs the same options except for maxAge
const { maxAge, ...clearCookieOptions } = refreshCookieOptions; //clearCookieOptions is used to clear the cookie when logging out