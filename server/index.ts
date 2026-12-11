import express from 'express';
import cookieParser from 'cookie-parser';
import { authRouter } from './auth.ts';

const app = express();
app.use(express.json());   // parses JSON request bodies into req.body
app.use(cookieParser());   // parses the Cookie header into req.cookies
app.use('/api', authRouter);

const PORT = 8000;
app.listen(PORT, () => console.log(`API listening on http://localhost:${PORT}`));
