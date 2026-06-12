import { Router, type IRouter } from "express";
import healthRouter from "./health";
import studentsRouter from "./students";
import roomsRouter from "./rooms";
import feesRouter from "./fees";
import attendanceRouter from "./attendance";
import visitorsRouter from "./visitors";
import complaintsRouter from "./complaints";
import messRouter from "./mess";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(studentsRouter);
router.use(roomsRouter);
router.use(feesRouter);
router.use(attendanceRouter);
router.use(visitorsRouter);
router.use(complaintsRouter);
router.use(messRouter);
router.use(dashboardRouter);

export default router;
