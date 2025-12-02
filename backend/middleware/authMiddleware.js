exports.protect = (req, res, next) => {
    if (!req.session.user)
        return res.json({ success: false, msg: "Not authenticated" });
    next();
};
